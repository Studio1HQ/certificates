import "server-only";
import { db } from "@/lib/db";
import type { CertificateRecord, EventRecord, Role, TemplateDesign, TemplateField } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

// Columns selected wherever an event is read, aliased "e".
const EVENT_COLUMNS = `
  e.id, e.slug, e.name, e.kind, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, e.venue, e.partner,
  e.tagline, e.summary, e.description, e.hosts, e.sessions, e.partners, e.luma_event_id,
  e.eligibility, e.published, e.email_subject, e.email_message, e.template_id, e.show_partner_logos`;

// Whether participant "p" of event "e" qualifies for a certificate.
export const ELIGIBLE = `(p.role <> 'participant' or p.checked_in
  or (e.eligibility = 'registered' and coalesce(p.approval_status, 'approved') = 'approved'))`;

export function toEvent(r: Row): EventRecord {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    kind: r.kind,
    startsOn: r.starts_on ?? "",
    venue: r.venue,
    partner: r.partner,
    tagline: r.tagline,
    summary: r.summary,
    description: r.description,
    hosts: r.hosts ?? [],
    sessions: r.sessions ?? [],
    partners: r.partners ?? [],
    lumaEventId: r.luma_event_id,
    eligibility: r.eligibility,
    published: r.published,
    emailSubject: r.email_subject ?? "",
    emailMessage: r.email_message ?? "",
    templateId: r.template_id ?? null,
    showPartnerLogos: Boolean(r.show_partner_logos),
  };
}

export function templateImageUrl(id: number, updatedAt: string | Date) {
  return `/template-image/${id}?v=${new Date(updatedAt).getTime()}`;
}

function toTemplate(r: Row): TemplateDesign {
  return {
    id: r.id,
    name: r.name,
    width: r.width,
    height: r.height,
    fields: (r.fields ?? []) as TemplateField[],
    imageUrl: templateImageUrl(r.id, r.updated_at),
  };
}

export async function getCertificate(id: string): Promise<CertificateRecord | null> {
  const key = decodeURIComponent(id).trim().toUpperCase();
  if (!/^S1-\d{4}-\d{1,6}$/.test(key)) return null;
  const rows = await db().query(
    `select c.id as cert_id, c.name as cert_name, c.issued_at, c.revoked_at, c.verification_hash, p.role, p.award, ${EVENT_COLUMNS},
            t.id as t_id, t.name as t_name, t.width as t_width, t.height as t_height, t.fields as t_fields, t.updated_at as t_updated_at
       from certificates c
       join participants p on p.id = c.participant_id
       join events e on e.id = p.event_id
       left join certificate_templates t on t.id = e.template_id
      where c.id = $1`,
    [key],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.cert_id,
    name: r.cert_name,
    role: r.role as Role,
    award: r.award,
    issuedAt: new Date(r.issued_at).toISOString(),
    revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
    verificationHash: r.verification_hash ?? "",
    event: toEvent(r),
    template: r.t_id
      ? toTemplate({ id: r.t_id, name: r.t_name, width: r.t_width, height: r.t_height, fields: r.t_fields, updated_at: r.t_updated_at })
      : null,
  };
}

// Issues certificates, in one statement, to eligible participants of an event who don't have one.
// Pass participantId to issue to one person only. IDs run per year: S1-2026-0001, S1-2026-0002…
export async function issueCertificates(eventId: number, participantId?: number): Promise<number> {
  const rows = await db().query(
    `with todo as (
       select p.id, p.name, row_number() over (order by p.created_at, p.id) as rn
         from participants p
         join events e on e.id = p.event_id
        where p.event_id = $1
          and ($2::int is null or p.id = $2)
          and ${ELIGIBLE}
          and not exists (select 1 from certificates c where c.participant_id = p.id)
     ),
     -- Year from the event date, or the year of issue while the date is to be confirmed.
     yr as (select coalesce(extract(year from starts_on), extract(year from now()))::int as y from events where id = $1),
     total as (select count(*)::int as n from todo),
     bump as (
       insert into certificate_counters (year, last)
       select yr.y, total.n from yr, total where total.n > 0
       on conflict (year) do update set last = certificate_counters.last + excluded.last
       returning last
     )
     insert into certificates (id, participant_id, name, verification_hash)
     select 'S1-' || yr.y || '-' || lpad((bump.last - total.n + todo.rn)::text, 4, '0'), todo.id, todo.name,
            encode(sha256(convert_to(todo.id::text || ':' || todo.name || ':' || gen_random_uuid()::text, 'UTF8')), 'hex')
       from todo, yr, total, bump
     on conflict (participant_id) do nothing
     returning id`,
    [eventId, participantId ?? null],
  );
  return rows.length;
}

export type FoundCertificate = { id: string; event: string; date: string; role: Role };

// Every valid certificate for an email across published events, issuing any that are due.
export async function findCertificatesByEmail(email: string): Promise<FoundCertificate[]> {
  const key = email.trim().toLowerCase();
  if (!key) return [];
  const due = await db().query(
    `select p.id, p.event_id from participants p join events e on e.id = p.event_id
      where p.email = $1 and e.published and ${ELIGIBLE}
        and not exists (select 1 from certificates c where c.participant_id = p.id)`,
    [key],
  );
  for (const d of due) await issueCertificates(d.event_id, d.id);

  const rows = await db().query(
    `select c.id, e.name as event, to_char(e.starts_on, 'YYYY-MM-DD') as date, p.role
       from certificates c
       join participants p on p.id = c.participant_id
       join events e on e.id = p.event_id
      where p.email = $1 and e.published and c.revoked_at is null
      order by e.starts_on desc nulls first`,
    [key],
  );
  return rows.map((r) => ({ id: r.id, event: r.event, date: r.date, role: r.role }));
}

/* ---------- Admin reads ---------- */

export type EventSummary = EventRecord & { participants: number; eligible: number; issued: number; checkedIn: number };

export async function listEvents(): Promise<EventSummary[]> {
  const rows = await db().query(
    `select ${EVENT_COLUMNS},
            count(p.id)::int as participants,
            count(p.id) filter (where p.checked_in)::int as checked_in,
            count(p.id) filter (where ${ELIGIBLE})::int as eligible,
            count(c.id)::int as issued
       from events e
       left join participants p on p.event_id = e.id
       left join certificates c on c.participant_id = p.id and c.revoked_at is null
      group by e.id
      order by e.starts_on desc nulls first, e.id desc`,
  );
  return rows.map((r) => ({
    ...toEvent(r),
    participants: r.participants,
    eligible: r.eligible,
    issued: r.issued,
    checkedIn: r.checked_in,
  }));
}

export async function getEventSummary(id: number): Promise<EventSummary | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const all = await listEvents();
  return all.find((e) => e.id === id) ?? null;
}

export type ParticipantRow = {
  id: number;
  eventId: number;
  email: string;
  name: string;
  role: Role;
  award: string | null;
  checkedIn: boolean;
  approvalStatus: string | null;
  source: string;
  eligible: boolean;
  certificateId: string | null;
  certificateName: string | null;
  revoked: boolean;
  emailStatus: "sent" | "failed" | null;
  emailError: string | null;
  emailedAt: string | null;
  opened: boolean;
};

function toParticipant(r: Row): ParticipantRow {
  return {
    id: r.id,
    eventId: r.event_id,
    email: r.email,
    name: r.name,
    role: r.role,
    award: r.award,
    checkedIn: r.checked_in,
    approvalStatus: r.approval_status,
    source: r.source,
    eligible: r.eligible,
    certificateId: r.certificate_id,
    certificateName: r.certificate_name,
    revoked: Boolean(r.revoked_at),
    emailStatus: r.email_status,
    emailError: r.email_error,
    emailedAt: r.emailed_at ? new Date(r.emailed_at).toISOString() : null,
    opened: Boolean(r.email_opened_at),
  };
}

const PARTICIPANT_SELECT = `
  select p.id, p.event_id, p.email, p.name, p.role, p.award, p.checked_in, p.approval_status, p.source,
         ${ELIGIBLE} as eligible, c.id as certificate_id, c.name as certificate_name, c.revoked_at,
         c.email_status, c.email_error, c.emailed_at, c.email_opened_at
    from participants p
    join events e on e.id = p.event_id
    left join certificates c on c.participant_id = p.id`;

// Search matches name or email. Escapes LIKE wildcards so "%" and "_" are taken literally.
export async function listParticipants(eventId: number, search = "", limit = 100, offset = 0) {
  const q = `%${search.trim().toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const [rows, count] = await Promise.all([
    db().query(
      `${PARTICIPANT_SELECT}
        where p.event_id = $1 and (p.email like $2 or lower(p.name) like $2)
        order by (p.role = 'participant'), p.name, p.id
        limit $3 offset $4`,
      [eventId, q, limit, offset],
    ),
    db().query(
      `select count(*)::int as n from participants p where p.event_id = $1 and (p.email like $2 or lower(p.name) like $2)`,
      [eventId, q],
    ),
  ]);
  return { rows: rows.map(toParticipant), total: count[0].n as number };
}

export async function getParticipant(id: number): Promise<ParticipantRow | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(`${PARTICIPANT_SELECT} where p.id = $1`, [id]);
  return rows[0] ? toParticipant(rows[0]) : null;
}

export async function getEvent(id: number): Promise<EventRecord | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(`select ${EVENT_COLUMNS} from events e where e.id = $1`, [id]);
  return rows[0] ? toEvent(rows[0]) : null;
}

export type Activity = { views: number; downloads: number; shares: number; opens: number; emailed: number };

// Totals for one event, one certificate, or everything.
export async function getActivity(scope: { eventId?: number; certificateId?: string } = {}): Promise<Activity> {
  const rows = await db().query(
    `select
       (select count(*)::int from certificate_activity a join certificates c on c.id = a.certificate_id
          join participants p on p.id = c.participant_id
         where a.action = 'view' and ($1::int is null or p.event_id = $1) and ($2::text is null or c.id = $2)) as views,
       (select count(*)::int from certificate_activity a join certificates c on c.id = a.certificate_id
          join participants p on p.id = c.participant_id
         where a.action in ('download_pdf', 'download_png', 'copy_image') and ($1::int is null or p.event_id = $1) and ($2::text is null or c.id = $2)) as downloads,
       (select count(*)::int from certificate_activity a join certificates c on c.id = a.certificate_id
          join participants p on p.id = c.participant_id
         where a.action like 'share_%' and ($1::int is null or p.event_id = $1) and ($2::text is null or c.id = $2)) as shares,
       (select count(*)::int from certificates c join participants p on p.id = c.participant_id
         where c.email_opened_at is not null and ($1::int is null or p.event_id = $1) and ($2::text is null or c.id = $2)) as opens,
       (select count(*)::int from certificates c join participants p on p.id = c.participant_id
         where c.email_status = 'sent' and ($1::int is null or p.event_id = $1) and ($2::text is null or c.id = $2)) as emailed`,
    [scope.eventId ?? null, scope.certificateId ?? null],
  );
  return rows[0] as Activity;
}

export const TRACKED = ["view", "download_pdf", "download_png", "copy_image", "share_linkedin", "share_x", "share_whatsapp", "share_facebook", "share_native"] as const;
export type TrackedAction = (typeof TRACKED)[number];

export async function track(certificateId: string, action: TrackedAction) {
  await db().query(
    `insert into certificate_activity (certificate_id, action) select id, $2 from certificates where id = $1`,
    [certificateId.toUpperCase(), action],
  );
}

export async function markOpened(token: string) {
  if (!/^[a-f0-9]{16,64}$/.test(token)) return;
  const rows = await db().query(
    `update certificates set email_opened_at = coalesce(email_opened_at, now()) where email_token = $1 returning id`,
    [token],
  );
  if (rows[0]) await db().query(`insert into certificate_activity (certificate_id, action) values ($1, 'email_open')`, [rows[0].id]);
}

/* ---------- Templates ---------- */

export type TemplateSummary = TemplateDesign & { events: number };

// Never selects image_data here: images are served by /template-image/[id].
export async function listTemplates(): Promise<TemplateSummary[]> {
  const rows = await db().query(
    `select t.id, t.name, t.width, t.height, t.fields, t.updated_at, count(e.id)::int as events
       from certificate_templates t
       left join events e on e.template_id = t.id
      group by t.id
      order by t.updated_at desc`,
  );
  return rows.map((r) => ({ ...toTemplate(r), events: r.events }));
}

export async function getTemplate(id: number): Promise<TemplateDesign | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(
    `select id, name, width, height, fields, updated_at from certificate_templates where id = $1`,
    [id],
  );
  return rows[0] ? toTemplate(rows[0]) : null;
}

export async function getTemplateImage(id: number): Promise<{ data: Buffer; type: string } | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(`select image_data, image_type from certificate_templates where id = $1`, [id]);
  return rows[0] ? { data: Buffer.from(rows[0].image_data, "base64"), type: rows[0].image_type } : null;
}
