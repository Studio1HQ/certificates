-- Built-in certificate designs. Organisers pick one per event; nothing is uploaded.
create table certificate_designs (
  key         text primary key,
  name        text not null,
  description text not null default '',
  sort        integer not null default 0,
  enabled     boolean not null default true
);

insert into certificate_designs (key, name, description, sort) values
  ('classic',   'Studio1 Classic', 'Bold title with the Studio1 geometric strip. The signature look.', 1),
  ('minimal',   'Minimal',         'Quiet and centred, with a fine frame and plenty of white space.', 2),
  ('heritage',  'Heritage',        'Cream paper, a double border and serif lettering. Formal and timeless.', 3),
  ('midnight',  'Midnight',        'Charcoal with orange accents. Striking on screens and socials.', 4),
  ('spotlight', 'Spotlight',       'A warm orange header band with a clean white body.', 5),
  ('blueprint', 'Blueprint',       'Paper and grid with a selection frame, in the Studio1 working-sheet style.', 6);

alter table events add column design_key text not null default 'classic' references certificate_designs (key);
-- Uploaded templates are no longer used.
update events set template_id = null;
