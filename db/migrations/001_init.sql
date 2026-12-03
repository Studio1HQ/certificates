-- Events: one row per Studio1 event (session, hackathon, workshop…).
create table events (
  id            serial primary key,
  slug          text not null unique,
  name          text not null,
  kind          text not null default 'session'
                check (kind in ('session', 'hackathon', 'workshop', 'meetup', 'conference')),
  starts_on     date not null,
  venue         text not null default '',
  partner       text not null default '',
  tagline       text not null default '',
  summary       text not null default '',
  description   text not null default '',          -- paragraph printed on the certificate
  hosts         jsonb not null default '[]',        -- [{ name, role, photo }]
  sessions      jsonb not null default '[]',        -- ["Voice Agents 101", …]
  partners      jsonb not null default '[]',        -- [{ name, logo }]
  luma_event_id text,
  eligibility   text not null default 'checked_in'
                check (eligibility in ('checked_in', 'registered')),
  published     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Participants: everyone imported for an event (Luma CSV, Luma API or added by hand).
create table participants (
  id              serial primary key,
  event_id        integer not null references events (id) on delete cascade,
  email           text not null check (email = lower(email)),
  name            text not null,
  role            text not null default 'participant'
                  check (role in ('participant', 'winner', 'runner_up', 'mentor', 'judge', 'speaker', 'volunteer', 'organizer')),
  award           text,                               -- e.g. "1st Place"
  checked_in      boolean not null default false,
  approval_status text,                               -- from Luma: approved, pending_approval, declined, waitlist…
  luma_guest_id   text,
  source          text not null default 'manual' check (source in ('manual', 'csv', 'luma')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (event_id, email)
);

create index participants_email_idx on participants (email);

-- Certificates: one per participant, created when issued.
create table certificates (
  id             text primary key,                    -- S1-2026-0007
  participant_id integer not null unique references participants (id) on delete cascade,
  name           text not null,                       -- name as printed
  issued_at      timestamptz not null default now(),
  revoked_at     timestamptz,
  emailed_at     timestamptz
);

-- Running number for certificate IDs, per year.
create table certificate_counters (
  year integer primary key,
  last integer not null
);
