"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, ADMIN_MAX_AGE, adminToken, safeEqual } from "@/lib/admin-auth";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/db";
import { getEvent, issueCertificates } from "@/lib/data";
import { emailConfigured, sendCertificateEmails, type Recipient } from "@/lib/email";
import { readUpload, tidyName } from "@/lib/import";
import { getOrigin } from "@/lib/site";
import { EVENT_KINDS, FIELD_FONTS, ROLES, type Role, type TemplateField } from "@/lib/types";

export type FormState = { ok?: string; error?: string } | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- Sign in ---------- */

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const expected = process.env.ADMIN_PASSWORD;
  const token = await adminToken();
  if (!expected || !token) return { error: "Sign-in isn't set up. Add ADMIN_PASSWORD and ADMIN_SECRET." };
  if (!safeEqual(str(form, "password"), expected)) return { error: "That password isn't right." };
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
  redirect("/organiser");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/organiser/login");
}

/* ---------- Events ---------- */

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 80);
}

const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export async function saveEvent(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  const name = str(form, "name");
  const startsOn = str(form, "starts_on");
  const kind = str(form, "kind");
  if (!name) return { error: "Give the event a name." };
  // The date can be left blank while it's tentative.
  if (startsOn && !/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { error: "Enter a valid date, or leave it blank until it's confirmed." };
  if (!(EVENT_KINDS as readonly string[]).includes(kind)) return { error: "Pick an event type." };

  const slug = slugify(str(form, "slug") || (startsOn ? `${name} ${startsOn.slice(0, 4)}` : name));
  const templateId = Number(str(form, "template_id")) || null;
  const hosts = lines(str(form, "hosts")).map((l) => {
    const [n = "", role = "", photo = ""] = l.split("|").map((x) => x.trim());
    return { name: n, role, photo };
  });
  const partners = lines(str(form, "partners")).map((l) => {
    const [n = "", logo = ""] = l.split("|").map((x) => x.trim());
    return { name: n, logo };
  });
  const values = [
    slug,
    name,
    kind,
    startsOn || null,
    str(form, "venue"),
    str(form, "partner"),
    str(form, "tagline"),
    str(form, "summary"),
    str(form, "description"),
    JSON.stringify(hosts.filter((h) => h.name)),
    JSON.stringify(lines(str(form, "sessions"))),
    JSON.stringify(partners.filter((p) => p.name)),
    str(form, "luma_event_id") || null,
    str(form, "eligibility") === "registered" ? "registered" : "checked_in",
    form.get("published") === "on",
    str(form, "email_subject"),
    str(form, "email_message"),
    templateId,
    form.get("show_partner_logos") === "on",
  ];

  let savedId = id;
  try {
    if (id) {
      await db().query(
        `update events set slug=$1, name=$2, kind=$3, starts_on=$4, venue=$5, partner=$6, tagline=$7, summary=$8,
           description=$9, hosts=$10::jsonb, sessions=$11::jsonb, partners=$12::jsonb, luma_event_id=$13,
           eligibility=$14, published=$15, email_subject=$16, email_message=$17, template_id=$18, show_partner_logos=$19,
           updated_at=now()
         where id=$20`,
        [...values, id],
      );
    } else {
      const rows = await db().query(
        `insert into events (slug, name, kind, starts_on, venue, partner, tagline, summary, description, hosts, sessions,
           partners, luma_event_id, eligibility, published, email_subject, email_message, template_id, show_partner_logos)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18,$19) returning id`,
        values,
      );
      savedId = rows[0].id;
    }
  } catch (err) {
    if (String(err).includes("events_slug_key")) return { error: "Another event already uses that URL name. Change the slug." };
    throw err;
  }
  revalidatePath("/organiser", "layout");
  redirect(`/organiser/events/${savedId}`);
}

export async function setPublished(eventId: number, published: boolean) {
  await requireAdmin();
  await db().query(`update events set published=$2, updated_at=now() where id=$1`, [eventId, published]);
  revalidatePath("/organiser", "layout");
}

export async function deleteEvent(eventId: number) {
  await requireAdmin();
  const rows = await db().query(
    `select count(*)::int as n from certificates c join participants p on p.id=c.participant_id where p.event_id=$1`,
    [eventId],
  );
  if (rows[0].n > 0) return;
  await db().query(`delete from events where id=$1`, [eventId]);
  revalidatePath("/organiser", "layout");
  redirect("/organiser");
}

/* ---------- Participants ---------- */

export async function importParticipants(eventId: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV or Excel file." };
  if (!/\.(csv|xlsx)$/i.test(file.name)) return { error: "Upload a .csv or .xlsx file." };

  let parsed;
  try {
    parsed = await readUpload(file);
  } catch {
    return { error: "That file couldn't be read. Export it again as CSV or .xlsx." };
  }
  if (!parsed.rows.length) return { error: "No rows with a name and a valid email were found." };

  const r = parsed.rows;
  const source = parsed.format === "luma" ? "csv" : "csv";
  const rows = await db().query(
    `insert into participants (event_id, email, name, checked_in, approval_status, luma_guest_id, role, award, source)
     select $1, t.email, t.name, t.checked_in, t.approval_status, t.luma_guest_id, coalesce(t.role, 'participant'), t.award, $10
       from unnest($2::text[], $3::text[], $4::bool[], $5::text[], $6::text[], $7::text[], $8::text[])
         as t(email, name, checked_in, approval_status, luma_guest_id, role, award)
     on conflict (event_id, email) do update set
       name = excluded.name,
       checked_in = participants.checked_in or excluded.checked_in,
       approval_status = coalesce(excluded.approval_status, participants.approval_status),
       luma_guest_id = coalesce(excluded.luma_guest_id, participants.luma_guest_id),
       role = case when $9 then excluded.role else participants.role end,
       award = coalesce(excluded.award, participants.award),
       updated_at = now()
     returning (xmax = 0) as inserted`,
    [
      eventId,
      r.map((x) => x.email),
      r.map((x) => x.name),
      r.map((x) => x.checkedIn),
      r.map((x) => x.approvalStatus),
      r.map((x) => x.lumaGuestId),
      r.map((x) => x.role),
      r.map((x) => x.award),
      r.some((x) => x.role),
      source,
    ],
  );
  const added = rows.filter((x) => x.inserted).length;
  revalidatePath(`/organiser/events/${eventId}`);
  const checked = r.filter((x) => x.checkedIn).length;
  return {
    ok: `Imported ${r.length} ${r.length === 1 ? "person" : "people"}: ${added} new, ${r.length - added} updated, ${checked} checked in.${
      parsed.skipped ? ` Skipped ${parsed.skipped} ${parsed.skipped === 1 ? "row" : "rows"} without a name or valid email.` : ""
    }`,
  };
}

export async function addParticipant(eventId: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const email = str(form, "email").toLowerCase();
  const name = tidyName(str(form, "name"));
  const role = str(form, "role") as Role;
  if (!EMAIL.test(email)) return { error: "Enter a valid email." };
  if (!name) return { error: "Enter their name." };
  if (!ROLES.includes(role)) return { error: "Pick a role." };
  try {
    await db().query(
      `insert into participants (event_id, email, name, role, award, checked_in, source) values ($1,$2,$3,$4,$5,true,'manual')`,
      [eventId, email, name, role, str(form, "award") || null],
    );
  } catch (err) {
    if (String(err).includes("participants_event_id_email_key")) return { error: "That email is already on this event." };
    throw err;
  }
  revalidatePath(`/organiser/events/${eventId}`);
  return { ok: `Added ${name}.` };
}

export async function updateParticipant(id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name").replace(/\s+/g, " ");
  const role = str(form, "role") as Role;
  if (!EMAIL.test(email)) return { error: "Enter a valid email." };
  if (!name) return { error: "Enter their name." };
  if (!ROLES.includes(role)) return { error: "Pick a role." };
  try {
    const rows = await db().query(
      `update participants set email=$2, name=$3, role=$4, award=$5, checked_in=$6, updated_at=now() where id=$1 returning event_id`,
      [id, email, name, role, str(form, "award") || null, form.get("checked_in") === "on"],
    );
    // The printed name follows the participant's name.
    await db().query(`update certificates set name=$2 where participant_id=$1`, [id, name]);
    revalidatePath(`/organiser/events/${rows[0]?.event_id}`);
  } catch (err) {
    if (String(err).includes("participants_event_id_email_key")) return { error: "Another person on this event has that email." };
    throw err;
  }
  revalidatePath(`/organiser/participants/${id}`);
  return { ok: "Saved." };
}

export async function setRole(id: number, role: Role) {
  await requireAdmin();
  if (!ROLES.includes(role)) return;
  const rows = await db().query(`update participants set role=$2, updated_at=now() where id=$1 returning event_id`, [id, role]);
  revalidatePath(`/organiser/events/${rows[0]?.event_id}`);
}

export async function setCheckedIn(id: number, checkedIn: boolean) {
  await requireAdmin();
  const rows = await db().query(`update participants set checked_in=$2, updated_at=now() where id=$1 returning event_id`, [id, checkedIn]);
  revalidatePath(`/organiser/events/${rows[0]?.event_id}`);
}

export async function deleteParticipant(id: number) {
  await requireAdmin();
  const rows = await db().query(`delete from participants where id=$1 returning event_id`, [id]);
  revalidatePath(`/organiser/events/${rows[0]?.event_id}`);
  redirect(`/organiser/events/${rows[0]?.event_id}`);
}

/* ---------- Certificates ---------- */

export async function issueAll(eventId: number): Promise<FormState> {
  await requireAdmin();
  const n = await issueCertificates(eventId);
  revalidatePath("/organiser", "layout");
  return { ok: n ? `Generated ${n} ${n === 1 ? "certificate" : "certificates"}.` : "Everyone eligible already has a certificate." };
}

export async function issueOne(participantId: number) {
  await requireAdmin();
  const rows = await db().query(`select event_id from participants where id=$1`, [participantId]);
  if (rows[0]) await issueCertificates(rows[0].event_id, participantId);
  revalidatePath("/organiser", "layout");
}

export async function setRevoked(certificateId: string, revoked: boolean) {
  await requireAdmin();
  await db().query(`update certificates set revoked_at = case when $2 then now() else null end where id=$1`, [certificateId, revoked]);
  revalidatePath("/organiser", "layout");
}

/* ---------- Email ---------- */

async function recipients(eventId: number, onlyUnsent: boolean, certificateId?: string): Promise<Recipient[]> {
  // Give every certificate an open-tracking token first.
  await db().query(
    `update certificates c set email_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
       from participants p where p.id = c.participant_id and p.event_id = $1 and c.email_token is null`,
    [eventId],
  );
  const rows = await db().query(
    `select c.id, c.name, c.email_token, p.email, p.role
       from certificates c join participants p on p.id = c.participant_id
      where p.event_id = $1 and c.revoked_at is null
        and ($2::bool = false or c.emailed_at is null or c.email_status = 'failed')
        and ($3::text is null or c.id = $3)
      order by c.id`,
    [eventId, onlyUnsent, certificateId ?? null],
  );
  return rows.map((r) => ({ certificateId: r.id, name: r.name, email: r.email, role: r.role, token: r.email_token }));
}

async function deliver(eventId: number, list: Recipient[]): Promise<FormState> {
  if (!emailConfigured()) return { error: "Email isn't set up yet. Add RESEND_API_KEY and EMAIL_FROM." };
  const event = await getEvent(eventId);
  if (!event) return { error: "Event not found." };
  if (!list.length) return { ok: "Everyone has already been emailed." };
  const results = await sendCertificateEmails(event, list, await getOrigin());
  // One statement for the whole batch, however many people were emailed.
  await db().query(
    `update certificates c set emailed_at = now(), email_status = t.status, email_error = t.error
       from unnest($1::text[], $2::text[], $3::text[]) as t(id, status, error)
      where c.id = t.id`,
    [results.map((r) => r.certificateId), results.map((r) => (r.ok ? "sent" : "failed")), results.map((r) => r.error ?? null)],
  );
  revalidatePath("/organiser", "layout");
  const sent = results.filter((r) => r.ok).length;
  const failed = results.length - sent;
  return failed ? { error: `Sent ${sent}, ${failed} failed. ${results.find((r) => !r.ok)?.error ?? ""}` } : { ok: `Emailed ${sent} ${sent === 1 ? "person" : "people"}.` };
}

export async function emailPending(eventId: number): Promise<FormState> {
  await requireAdmin();
  return deliver(eventId, await recipients(eventId, true));
}

export async function emailOne(eventId: number, certificateId: string): Promise<FormState> {
  await requireAdmin();
  return deliver(eventId, await recipients(eventId, false, certificateId));
}

// Sends the first certificate's email to the organiser's own address, without marking anything sent.
export async function emailTest(eventId: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (!emailConfigured()) return { error: "Email isn't set up yet. Add RESEND_API_KEY and EMAIL_FROM." };
  const to = str(form, "to").toLowerCase();
  if (!EMAIL.test(to)) return { error: "Enter the email to send the test to." };
  const event = await getEvent(eventId);
  const sample = (await recipients(eventId, false))[0];
  if (!event || !sample) return { error: "Generate at least one certificate first." };
  const [res] = await sendCertificateEmails(event, [{ ...sample, email: to }], await getOrigin());
  return res.ok ? { ok: `Test sent to ${to}.` } : { error: res.error ?? "The test didn't send." };
}

/* ---------- Certificate templates ---------- */

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE = 8 * 1024 * 1024;

// A starting layout for a new template: every placeholder, ready to drag into place.
function starterFields(): TemplateField[] {
  const base = { w: 80, font: "sans" as const, weight: 500 as const, color: "#141414", align: "center" as const, upper: false, spacing: 0 };
  return [
    { ...base, id: "name", kind: "text", label: "Participant name", text: "{name}", x: 50, y: 44, size: 5, font: "serif" },
    { ...base, id: "event", kind: "text", label: "Event name", text: "{event}", x: 50, y: 56, size: 2.2, upper: true, spacing: 0.04 },
    { ...base, id: "issue", kind: "text", label: "Issue date", text: "Date of issue: {issue_date}", x: 50, y: 64, size: 1.4, weight: 400 },
    { ...base, id: "cid", kind: "text", label: "Certificate ID", text: "Certificate ID: {id}", x: 6, y: 90, w: 50, size: 1.1, font: "mono", weight: 400, align: "left" },
    { ...base, id: "hash", kind: "text", label: "Verification hash", text: "Verification: {hash}", x: 6, y: 94, w: 50, size: 1, font: "mono", weight: 400, align: "left", color: "#52525b" },
    { ...base, id: "qr", kind: "qr", label: "QR code", text: "", x: 90, y: 84, w: 10, size: 1 },
  ];
}

function cleanFields(raw: unknown): TemplateField[] | null {
  if (!Array.isArray(raw) || raw.length > 40) return null;
  const num = (v: unknown, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : null;
  };
  const out: TemplateField[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const x = num(r.x, 0, 100), y = num(r.y, 0, 100), w = num(r.w, 1, 100), size = num(r.size, 0.3, 20), spacing = num(r.spacing, -0.2, 1);
    if (x === null || y === null || w === null || size === null || spacing === null) return null;
    const kind = r.kind === "qr" ? "qr" : "text";
    out.push({
      id: String(r.id ?? "").replace(/[^\w-]/g, "").slice(0, 40) || Math.random().toString(36).slice(2, 10),
      kind,
      label: String(r.label ?? "Field").slice(0, 60),
      text: kind === "qr" ? "" : String(r.text ?? "").slice(0, 400),
      x, y, w, size, spacing,
      font: (FIELD_FONTS as readonly string[]).includes(String(r.font)) ? (r.font as TemplateField["font"]) : "sans",
      weight: r.weight === 700 ? 700 : r.weight === 500 ? 500 : 400,
      color: /^#[0-9a-f]{6}$/i.test(String(r.color)) ? String(r.color) : "#141414",
      align: r.align === "left" || r.align === "right" ? r.align : "center",
      upper: Boolean(r.upper),
    });
  }
  return out;
}

export async function uploadTemplate(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(form, "name");
  const file = form.get("file");
  const width = Math.round(Number(form.get("width")));
  const height = Math.round(Number(form.get("height")));
  if (!name) return { error: "Give the template a name." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose your certificate design (PNG, JPG or WebP)." };
  if (!IMAGE_TYPES.includes(file.type)) return { error: "Upload a PNG, JPG or WebP image. Export PDFs as PNG first." };
  if (file.size > MAX_IMAGE) return { error: "That image is over 8 MB. Export it a little smaller." };
  if (!(width >= 300 && height >= 200 && width <= 12000 && height <= 12000)) return { error: "That image is too small. Use at least 1600 px wide for sharp prints." };

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const rows = await db().query(
    `insert into certificate_templates (name, image_data, image_type, width, height, fields)
     values ($1, $2, $3, $4, $5, $6::jsonb) returning id`,
    [name.slice(0, 80), data, file.type, width, height, JSON.stringify(starterFields())],
  );
  revalidatePath("/organiser", "layout");
  redirect(`/organiser/templates/${rows[0].id}`);
}

export async function saveTemplate(id: number, name: string, fieldsJson: string): Promise<FormState> {
  await requireAdmin();
  let parsed: unknown;
  try {
    parsed = JSON.parse(fieldsJson);
  } catch {
    return { error: "The layout couldn't be read. Reload and try again." };
  }
  const fields = cleanFields(parsed);
  if (!fields) return { error: "Some placeholder settings are invalid." };
  if (!name.trim()) return { error: "Give the template a name." };
  await db().query(`update certificate_templates set name = $2, fields = $3::jsonb, updated_at = now() where id = $1`, [
    id,
    name.trim().slice(0, 80),
    JSON.stringify(fields),
  ]);
  revalidatePath("/organiser", "layout");
  revalidatePath("/certificate", "layout");
  return { ok: "Template saved. Every certificate using it now shows this layout." };
}

export async function deleteTemplate(id: number) {
  await requireAdmin();
  // Events using it fall back to the Studio1 design.
  await db().query(`delete from certificate_templates where id = $1`, [id]);
  revalidatePath("/organiser", "layout");
  redirect("/organiser/templates");
}
