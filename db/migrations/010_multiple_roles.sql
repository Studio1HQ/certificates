-- One person can hold several certificates for the same event: a row per role
-- (e.g. participant, then Top 25 finalist, then winner), each with its own certificate.
alter table participants drop constraint if exists participants_event_id_email_key;
alter table participants add constraint participants_event_email_role_key unique (event_id, email, role);
