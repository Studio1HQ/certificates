-- Upcoming-event card on the certificate site: the Luma registration link, and whether to show it.
alter table events add column register_url text not null default '';
alter table events add column promote boolean not null default true;
