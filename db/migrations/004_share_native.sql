-- Track shares through the device share sheet (with the certificate image attached).
alter table certificate_activity drop constraint if exists certificate_activity_action_check;
alter table certificate_activity add constraint certificate_activity_action_check check (action in (
  'view', 'download_pdf', 'download_png', 'copy_image',
  'share_linkedin', 'share_x', 'share_whatsapp', 'share_facebook', 'share_native', 'email_open'));
