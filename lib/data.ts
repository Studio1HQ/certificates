import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import type { CertificateRecord, DesignInfo, EventRecord, Role } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

// Columns selected wherever an event is read, aliased "e".
const EVENT_COLUMNS = `
  e.id, e.slug, e.name, e.kind, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, to_char(e.ends_on, 'YYYY-MM-DD') as ends_on, e.venue, e.partner,
  e.tagline, e.summary, e.description, e.hosts, e.sessions, e.partners, e.luma_event_id,
  e.eligibility, e.published, e.email_subject, e.email_message, e.template_id, e.show_partner_logos, e.series, e.edition, e.design_key, e.register_url, e.promote`;

// Whether participant "p" of event "e" qualifies for a certificate.
// Buildathon gives no certificates to judges.
export const ELIGIBLE = `(not (p.role = 'judge' and e.design_key = 'buildathon')
  and (p.role <> 'participant' or p.checked_in
  or (e.eligibility = 'registered' and coalesce(p.approval_status, 'approved') = 'approved')))`;

export function toEvent(r: Row): EventRecord {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    kind: r.kind,
    startsOn: r.starts_on ?? "",
    endsOn: r.ends_on ?? "",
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
    series: r.series ?? "",
    edition: r.edition ?? "",
    designKey: r.design_key ?? "classic",
    registerUrl: r.register_url ?? "",
    promote: r.promote ?? true,
  };
}

export const CERT_TAG = "certificates";

export const getCertificate = cache((id: string) => cachedCertificate(decodeURIComponent(id).trim().toUpperCase()));

// Certificates are read far more often than they change, so their pages come from a cache
// that organiser actions clear (revalidateTag(CERT_TAG)).
const cachedCertificate = unstable_cache((id: string) => loadCertificate(id), ["certificate"], { tags: [CERT_TAG], revalidate: 600 });

async function loadCertificate(id: string): Promise<CertificateRecord | null> {
  const key = decodeURIComponent(id).trim().toUpperCase();
  if (!/^S1-\d{4}-\d{1,6}$/.test(key)) return null;
  const rows = await db().query(
    `select c.id as cert_id, c.name as cert_name, c.issued_at, c.revoked_at, c.verification_hash, p.role, p.award, ${EVENT_COLUMNS}
       from certificates c
       join participants p on p.id = c.participant_id
       join events e on e.id = p.event_id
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
  };
}

export type PersonCertificate = { id: string; role: Role; award: string | null; event: string; date: string };

// The best result first, participation last.
const ROLE_ORDER = `array_position(array['winner','runner_up','track_winner','finalist','speaker','mentor','judge','organizer','volunteer','participant'], p.role::text)`;

// Every valid certificate the same person has, this one included: from this event, and from any other live one.
// Newest event first, and the best result first within an event.
export const personCertificates = unstable_cache(
  async (certificateId: string): Promise<PersonCertificate[]> => {
    const rows = await db().query(
      `select c.id, p.role, p.award, e.name as event, to_char(e.starts_on, 'YYYY-MM-DD') as date
         from certificates mine
         join participants me on me.id = mine.participant_id
         join participants p on p.email = me.email
         join events e on e.id = p.event_id
         join certificates c on c.participant_id = p.id
        where mine.id = $1 and c.revoked_at is null and (e.published or e.id = me.event_id)
        order by e.starts_on desc nulls first, e.id, ${ROLE_ORDER}, c.id`,
      [certificateId],
    );
    return rows.map((r) => ({ id: r.id, role: r.role, award: r.award, event: r.event, date: r.date ?? "" }));
  },
  ["person-certificates-v2"],
  { tags: [CERT_TAG], revalidate: 600 },
);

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

export type FoundCertificate = { id: string; event: string; date: string; role: Role; award: string | null };

// Every valid certificate for an email across published events, issuing any that are due.
export async function findCertificatesByEmail(email: string): Promise<FoundCertificate[]> {
  const key = email.trim().toLowerCase();
  if (!key) return [];
  // One round trip in the usual case: the person's certificates, plus anything still due.
  const read = () =>
    db().query(
      `select c.id, c.revoked_at, p.id as participant_id, p.event_id, p.role, p.award, e.name as event,
              to_char(e.starts_on, 'YYYY-MM-DD') as date, e.starts_on
         from participants p
         join events e on e.id = p.event_id
         left join certificates c on c.participant_id = p.id
        where p.email = $1 and e.published and (c.id is not null or ${ELIGIBLE})
        -- Newest event first, and the best result first within an event.
        order by e.starts_on desc nulls first, e.id, array_position(array['winner','runner_up','track_winner','finalist'], p.role::text) nulls last, c.id`,
      [key],
    );
  let rows = await read();
  const due = rows.filter((r) => !r.id);
  if (due.length) {
    await Promise.all(due.map((d) => issueCertificates(d.event_id, d.participant_id)));
    revalidateTag(CERT_TAG); // the drop-down on their certificate page must list the new one
    rows = await read();
  }
  return rows
    .filter((r) => r.id && !r.revoked_at)
    .map((r) => ({ id: r.id, event: r.event, date: r.date ?? "", role: r.role, award: r.award }));
}

/* ---------- Admin reads ---------- */

export type EventSummary = EventRecord & {
  participants: number; // people; one person can hold several roles, each with its own certificate
  checkedIn: number; // people who attended
  issued: number; // valid certificates
  due: number; // certificates that can be generated now
  notEligible: number; // attendees who don't qualify and have no certificate
  emailed: number; // valid certificates that were emailed
  unsent: number; // valid certificates still to email
};

export const listEvents = cache(async function listEvents(): Promise<EventSummary[]> {
  const rows = await db().query(
    `select ${EVENT_COLUMNS},
            count(distinct p.email)::int as participants,
            count(distinct p.email) filter (where p.checked_in)::int as checked_in,
            count(c.id) filter (where c.revoked_at is null)::int as issued,
            count(p.id) filter (where c.id is null and ${ELIGIBLE})::int as due,
            count(p.id) filter (where c.id is null and not ${ELIGIBLE})::int as not_eligible,
            count(c.id) filter (where c.revoked_at is null and c.email_status = 'sent')::int as emailed,
            count(c.id) filter (where c.revoked_at is null and (c.emailed_at is null or c.email_status = 'failed'))::int as unsent
       from events e
       left join participants p on p.event_id = e.id
       left join certificates c on c.participant_id = p.id
      group by e.id
      order by e.starts_on desc nulls first, e.id desc`,
  );
  return rows.map((r) => ({
    ...toEvent(r),
    participants: r.participants,
    checkedIn: r.checked_in,
    issued: r.issued,
    due: r.due,
    notEligible: r.not_eligible,
    emailed: r.emailed,
    unsent: r.unsent,
  }));
});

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
  avatarHash: string;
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
    avatarHash: createHash("sha256").update(String(r.email).trim().toLowerCase()).digest("hex"),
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
export type AttendeeFilter = "all" | "attended" | "absent" | "due" | "issued";

const FILTERS: Record<AttendeeFilter, string> = {
  all: "true",
  attended: "p.checked_in",
  absent: "not p.checked_in",
  due: `(${ELIGIBLE} and not exists (select 1 from certificates c2 where c2.participant_id = p.id))`,
  issued: "exists (select 1 from certificates c2 where c2.participant_id = p.id)",
};

// Search matches name or email. Escapes LIKE wildcards so "%" and "_" are taken literally.
export async function listParticipants(eventId: number, search = "", limit = 100, offset = 0, filter: AttendeeFilter = "all") {
  const q = `%${search.trim().toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const where = FILTERS[filter] ?? "true";
  const [rows, count] = await Promise.all([
    db().query(
      `${PARTICIPANT_SELECT}
        where p.event_id = $1 and (p.email like $2 or lower(p.name) like $2) and ${where}
        order by (p.role = 'participant'), p.name, p.id
        limit $3 offset $4`,
      [eventId, q, limit, offset],
    ),
    db().query(
      `select count(*)::int as n from participants p join events e on e.id = p.event_id
        where p.event_id = $1 and (p.email like $2 or lower(p.name) like $2) and ${where}`,
      [eventId, q],
    ),
  ]);
  return { rows: rows.map(toParticipant), total: count[0].n as number };
}

// A few attendees' names, for the avatar stack on the event page.
export async function attendeeFaces(eventId: number, limit = 8): Promise<string[]> {
  const rows = await db().query(
    `select name from participants where event_id = $1 and checked_in order by updated_at desc, id desc limit $2`,
    [eventId, limit],
  );
  return rows.map((r) => r.name as string);
}

export async function getParticipant(id: number): Promise<ParticipantRow | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(`${PARTICIPANT_SELECT} where p.id = $1`, [id]);
  return rows[0] ? toParticipant(rows[0]) : null;
}

// Everything one person is listed as at an event: "Participant", "Track winner"…
export async function personRoles(eventId: number, email: string): Promise<{ id: number; role: Role; award: string | null }[]> {
  const rows = await db().query(`select p.id, p.role, p.award from participants p where p.event_id = $1 and p.email = $2 order by ${ROLE_ORDER}, p.id`, [eventId, email]);
  return rows.map((r) => ({ id: r.id, role: r.role, award: r.award }));
}

export async function getEvent(id: number): Promise<EventRecord | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db().query(`select ${EVENT_COLUMNS} from events e where e.id = $1`, [id]);
  return rows[0] ? toEvent(rows[0]) : null;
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


/* ---------- Certificate designs ---------- */

export async function listDesigns(): Promise<DesignInfo[]> {
  const rows = await db().query(
    `select d.key, d.name, d.description, count(e.id)::int as events
       from certificate_designs d
       left join events e on e.design_key = d.key
      where d.enabled
      group by d.key
      order by d.sort, d.name`,
  );
  return rows.map((r) => ({ key: r.key, name: r.name, description: r.description, events: r.events }));
}

/* ---------- Upcoming event card ---------- */

// live: a multi-day event that has started and not yet ended (the ticket reads "Happening now").
export type Promo = { id: number; title: string; name: string; edition: string; date: string; endDate: string; live: boolean; venue: string; url: string; logo: string; partner: string };

// The next upcoming event, for the card on the certificate site. Events with a Luma link come first;
// if none has one, the next event still shows (without a Register button). A multi-day event stays
// until its end date. If the newer columns aren't in the database yet, fall back to the plain next event.
export const nextPromo = unstable_cache(
  async (): Promise<Promo | null> => {
    const today = `(now() at time zone 'Asia/Kolkata')::date`;
    let rows: Record<string, any>[] | null = null;
    try {
      rows = await db().query(
        `select e.id, e.name, e.edition, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, to_char(e.ends_on, 'YYYY-MM-DD') as ends_on,
                (e.starts_on <= ${today}) as live, e.venue, e.register_url, e.partners, e.partner
           from events e
          where e.promote and coalesce(e.ends_on, e.starts_on) >= ${today}
          order by (e.register_url = '') , e.starts_on
          limit 1`,
      );
    } catch {}
    // Before migration 009 (no ends_on), or 008 (no promote): the plain next event.
    if (!rows) try {
      rows = await db().query(
        `select e.id, e.name, e.edition, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, e.venue, e.register_url, e.partners, e.partner
           from events e
          where e.promote and e.starts_on >= ${today}
          order by (e.register_url = '') , e.starts_on
          limit 1`,
      );
    } catch {
      rows = await db().query(
        `select e.id, e.name, e.edition, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, e.venue, '' as register_url, e.partners, e.partner
           from events e
          where e.starts_on >= ${today}
          order by e.starts_on
          limit 1`,
      );
    }
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      title: r.edition ? `${r.name} · ${r.edition}` : r.name,
      name: r.name,
      edition: r.edition ?? "",
      date: r.starts_on ?? "",
      endDate: r.ends_on ?? "",
      live: Boolean(r.live) && Boolean(r.ends_on),
      venue: r.venue ?? "",
      url: r.register_url ?? "",
      logo: (r.partners?.[0]?.logo as string) ?? "",
      partner: r.partner ?? "",
    };
  },
  ["next-promo-v3"],
  { tags: [CERT_TAG], revalidate: 600 },
);

export type PublicEvent = { name: string; date: string; venue: string; url: string; partner: string; kind: string };

// Upcoming events, for structured data on the home page (search and answer engines).
export const upcomingEvents = unstable_cache(
  async (): Promise<PublicEvent[]> => {
    const rows = await db().query(
      `select e.name, e.edition, e.kind, to_char(e.starts_on, 'YYYY-MM-DD') as starts_on, e.venue, e.register_url, e.partner
         from events e
        where e.starts_on >= (now() at time zone 'Asia/Kolkata')::date
        order by e.starts_on
        limit 12`,
    );
    return rows.map((r) => ({
      name: r.edition ? `${r.name} · ${r.edition}` : r.name,
      date: r.starts_on,
      venue: r.venue ?? "",
      url: r.register_url ?? "",
      partner: r.partner ?? "",
      kind: r.kind,
    }));
  },
  ["upcoming-events"],
  { tags: ["certificates"], revalidate: 600 },
);
