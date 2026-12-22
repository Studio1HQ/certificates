-- Buildathon: its own certificate design, a Top 25 finalist role, and an end date for multi-day events
-- (so a running event stays on the home-page ticket until its last day).
insert into certificate_designs (key, name, description, sort)
values ('buildathon', 'Buildathon', 'Orange contour panel with the Victoria Memorial, ivory paper and a wax seal.', 2)
on conflict (key) do update set name = excluded.name, description = excluded.description, enabled = true;

alter table participants drop constraint if exists participants_role_check;
alter table participants add constraint participants_role_check
  check (role in ('participant', 'finalist', 'winner', 'runner_up', 'mentor', 'judge', 'speaker', 'volunteer', 'organizer'));

alter table events add column if not exists ends_on date;
