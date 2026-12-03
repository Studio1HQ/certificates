-- Activity on certificates: views, downloads, copies and shares. No personal data.
create table certificate_activity (
  id             bigserial primary key,
  certificate_id text not null references certificates (id) on delete cascade,
  action         text not null check (action in (
                   'view', 'download_pdf', 'download_png', 'copy_image',
                   'share_linkedin', 'share_x', 'share_whatsapp', 'share_facebook', 'email_open')),
  created_at     timestamptz not null default now()
);

create index certificate_activity_cert_idx on certificate_activity (certificate_id, action);

-- Email delivery
alter table certificates add column email_status text check (email_status in ('sent', 'failed'));
alter table certificates add column email_error text;
alter table certificates add column email_token text unique;
alter table certificates add column email_opened_at timestamptz;

-- Per-event email wording
alter table events add column email_subject text not null default '';
alter table events add column email_message text not null default '';
