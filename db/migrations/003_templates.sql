-- Custom certificate templates: an uploaded background plus positioned placeholder fields.
create table certificate_templates (
  id         serial primary key,
  name       text not null,
  image_data text not null,               -- base64
  image_type text not null check (image_type in ('image/png', 'image/jpeg', 'image/webp')),
  width      integer not null check (width > 0),
  height     integer not null check (height > 0),
  fields     jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table events add column template_id integer references certificate_templates (id) on delete set null;

-- Partner and community logos stay off certificates unless an organiser turns them on.
alter table events add column show_partner_logos boolean not null default false;

-- Event dates can be tentative.
alter table events alter column starts_on drop not null;

-- A unique verification hash per certificate, printed on custom templates and shown on the verification page.
alter table certificates add column verification_hash text;
update certificates
   set verification_hash = encode(sha256(convert_to(id || ':' || name || ':' || gen_random_uuid()::text, 'UTF8')), 'hex')
 where verification_hash is null;
create unique index certificates_verification_hash_key on certificates (verification_hash);
