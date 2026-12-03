-- Events can belong to a series (e.g. "Studio1 Across the Campus"), with each event an edition (e.g. "TMSL").
alter table events add column series text not null default '';
alter table events add column edition text not null default '';

update events set series = 'Studio1 Across the Campus', edition = 'RCCIIT'
 where slug = 'studio1-across-the-campus-rcciit-2026';

-- Upcoming events, as drafts while they're being planned.
insert into events (slug, name, kind, starts_on, venue, series, edition, published, eligibility) values
  ('studio1-across-the-campus-tmsl-2026',  'Studio1 Across the Campus', 'meetup',    '2026-12-12', 'Kolkata', 'Studio1 Across the Campus', 'TMSL',  false, 'checked_in'),
  ('studio1-across-the-campus-iem-2026',   'Studio1 Across the Campus', 'meetup',    '2026-12-17', 'Kolkata', 'Studio1 Across the Campus', 'IEM',   false, 'checked_in'),

  ('studio1-across-the-campus-amity-2026', 'Studio1 Across the Campus', 'meetup',    '2026-12-23', 'Kolkata', 'Studio1 Across the Campus', 'Amity', false, 'checked_in'),
  ('studio1-across-the-campus-cu-2027',    'Studio1 Across the Campus', 'meetup',    '2027-01-15', 'Kolkata', 'Studio1 Across the Campus', 'CU',    false, 'checked_in')
on conflict (slug) do nothing;
