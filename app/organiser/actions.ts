"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, ADMIN_MAX_AGE, adminToken, safeEqual } from "@/lib/admin-auth";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/db";
import { CERT_TAG, ELIGIBLE, getEvent, issueCertificates } from "@/lib/data";
import { emailConfigured, sendCertificateEmails, type Recipient } from "@/lib/email";
import { readUpload, tidyName } from "@/lib/import";
import { getOrigin } from "@/lib/site";
import { EVENT_KINDS, ROLES, type Role } from "@/lib/types";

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
  // Back to the page they were on before signing in, if it's inside the organiser area.
  const next = str(form, "next");
  redirect(next.startsWith("/organiser") && !next.startsWith("//") && !next.startsWith("/organiser/login") ? next : "/organiser");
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
  const endsOn = str(form, "ends_on");
  if (endsOn && !/^\d{4}-\d{2}-\d{2}$/.test(endsOn)) return { error: "Enter a valid end date, or leave it blank." };
  if (endsOn && (!startsOn || endsOn < startsOn)) return { error: "The end date should be on or after the start date." };

  const edition = str(form, "edition");
  const slug = slugify(str(form, "slug") || [name, edition, startsOn.slice(0, 4)].filter(Boolean).join(" "));
  const designKey = str(form, "design_key") || "classic";
  const registerUrl = str(form, "register_url");
  if (registerUrl && !/^https:\/\/[^\s]+$/.test(registerUrl)) return { error: "The Luma link should start with https://" };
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
    str(form, "email_subject"),
    str(form, "email_message"),
    null,
    form.get("show_partner_logos") === "on",
    str(form, "series").slice(0, 80),
    str(form, "edition").slice(0, 60),
    designKey,
    str(form, "register_url").slice(0, 300),
    form.get("promote") === "on",
    endsOn || null,
  ];

  // Whether the event is live is set when it's created, then only by the Go live button.
  let savedId = id;
  try {
    if (id) {
      await db().query(
        `update events set slug=$1, name=$2, kind=$3, starts_on=$4, venue=$5, partner=$6, tagline=$7, summary=$8,
           description=$9, hosts=$10::jsonb, sessions=$11::jsonb, partners=$12::jsonb, luma_event_id=$13,
           eligibility=$14, email_subject=$15, email_message=$16, template_id=$17, show_partner_logos=$18,
           series=$19, edition=$20, design_key=$21, register_url=$22, promote=$23, ends_on=$24, updated_at=now()
         where id=$25`,
        [...values, id],
      );
    } else {
      const rows = await db().query(
        `insert into events (slug, name, kind, starts_on, venue, partner, tagline, summary, description, hosts, sessions,
           partners, luma_event_id, eligibility, email_subject, email_message, template_id, show_partner_logos, series, edition, design_key, register_url, promote, ends_on, published)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25) returning id`,
        [...values, form.get("published") === "on"],
      );
      savedId = rows[0].id;
    }
  } catch (err) {
    if (String(err).includes("events_slug_key")) return { error: "Another event already uses that URL name. Change the slug." };
    if (String(err).includes("design_key")) return { error: "Pick a certificate design." };
    throw err;
  }
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
  redirect(`/organiser/events/${savedId}`);
}

export async function setPublished(eventId: number, published: boolean) {
  await requireAdmin();
  await db().query(`update events set published=$2, updated_at=now() where id=$1`, [eventId, published]);
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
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
  revalidateTag(CERT_TAG);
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
     select $1, t.email, t.name, t.checked_in, t.approval_status, t.luma_guest_id, coalesce(t.role, 'participant'), t.award, $9
       from unnest($2::text[], $3::text[], $4::bool[], $5::text[], $6::text[], $7::text[], $8::text[])
         as t(email, name, checked_in, approval_status, luma_guest_id, role, award)
     on conflict (event_id, email, role) do update set
       name = excluded.name,
       checked_in = participants.checked_in or excluded.checked_in,
       approval_status = coalesce(excluded.approval_status, participants.approval_status),
       luma_guest_id = coalesce(excluded.luma_guest_id, participants.luma_guest_id),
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
      source,
    ],
  );
  const added = rows.filter((x) => x.inserted).length;
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG); // an award can change on a certificate that's already out
  // Someone can be listed once per role (participant, Top 30, winner…), so count people and rows separately.
  const people = new Set(r.map((x) => x.email)).size;
  const attended = new Set(r.filter((x) => x.checkedIn).map((x) => x.email)).size;
  const parts = [
    `Imported ${people} ${people === 1 ? "person" : "people"}${r.length > people ? ` with ${r.length} roles` : ""}, ${attended} attended.`,
    `${added} new, ${r.length - added} updated.`,
    parsed.skipped ? `Skipped ${parsed.skipped} ${parsed.skipped === 1 ? "row" : "rows"} without a name or valid email.` : "",
  ];
  return { ok: parts.filter(Boolean).join(" ") };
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
    if (String(err).includes("participants_event_email_role_key")) return { error: "That email already has this role on this event." };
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
    if (String(err).includes("participants_event_email_role_key")) return { error: "That email already has this role on this event." };
    throw err;
  }
  revalidatePath(`/organiser/participants/${id}`);
  revalidateTag(CERT_TAG);
  return { ok: "Saved." };
}

export async function setRole(id: number, role: Role): Promise<FormState> {
  await requireAdmin();
  if (!ROLES.includes(role)) return { error: "Pick a role." };
  try {
    const rows = await db().query(`update participants set role=$2, updated_at=now() where id=$1 returning event_id`, [id, role]);
    revalidatePath(`/organiser/events/${rows[0]?.event_id}`);
  } catch (err) {
    if (String(err).includes("participants_event_email_role_key")) return { error: "They already have this role." };
    throw err;
  }
  // The role is printed on the certificate.
  revalidateTag(CERT_TAG);
  return { ok: "Saved." };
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
  revalidateTag(CERT_TAG);
  return { ok: n ? `Generated ${n} ${n === 1 ? "certificate" : "certificates"}.` : "Everyone eligible already has a certificate." };
}

export async function issueOne(participantId: number) {
  await requireAdmin();
  const rows = await db().query(`select event_id from participants where id=$1`, [participantId]);
  if (rows[0]) await issueCertificates(rows[0].event_id, participantId);
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
}

export async function setRevoked(certificateId: string, revoked: boolean) {
  await requireAdmin();
  await db().query(`update certificates set revoked_at = case when $2 then now() else null end where id=$1`, [certificateId, revoked]);
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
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
    `select c.id, c.name, c.email_token, p.email, p.role, p.award
       from certificates c join participants p on p.id = c.participant_id
      where p.event_id = $1 and c.revoked_at is null
        and ($2::bool = false or c.emailed_at is null or c.email_status = 'failed')
        and ($3::text is null or c.id = $3)
      order by c.id`,
    [eventId, onlyUnsent, certificateId ?? null],
  );
  return rows.map((r) => ({ certificateId: r.id, name: r.name, email: r.email, role: r.role, award: r.award, token: r.email_token }));
}

async function deliver(eventId: number, list: Recipient[]): Promise<FormState> {
  if (!emailConfigured()) return { error: "Email isn't set up yet. Add RESEND_API_KEY and EMAIL_FROM." };
  const event = await getEvent(eventId);
  if (!event) return { error: "Event not found." };
  if (!event.published) return { error: "Make the event live first. Until then the links in the emails won't open." };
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
  revalidateTag(CERT_TAG);
  const sent = results.filter((r) => r.ok).length;
  const failed = results.length - sent;
  return failed ? { error: `Sent ${sent}, ${failed} failed. ${results.find((r) => !r.ok)?.error ?? ""}` } : { ok: `Sent ${sent} ${sent === 1 ? "email" : "emails"}.` };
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


/* ---------- Removing attendees ---------- */

// Deletes one attendee (and their certificate, if any) without leaving the page.
export async function removeParticipant(id: number): Promise<FormState> {
  await requireAdmin();
  const rows = await db().query(`delete from participants where id = $1 returning event_id`, [id]);
  if (rows[0]) revalidatePath(`/organiser/events/${rows[0].event_id}`);
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
  return rows[0] ? { ok: "Removed." } : { error: "That person was already removed." };
}

// Deletes everyone on an event who doesn't qualify for a certificate and doesn't have one.
export async function removeNotEligible(eventId: number): Promise<FormState> {
  await requireAdmin();
  const rows = await db().query(
    `delete from participants p using events e
      where e.id = p.event_id and p.event_id = $1
        and not ${ELIGIBLE}
        and not exists (select 1 from certificates c where c.participant_id = p.id)
      returning p.id`,
    [eventId],
  );
  revalidatePath(`/organiser/events/${eventId}`);
  revalidatePath("/organiser", "layout");
  revalidateTag(CERT_TAG);
  return { ok: rows.length ? `Removed ${rows.length} ${rows.length === 1 ? "person" : "people"}.` : "No one to remove." };
}
