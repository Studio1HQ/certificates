-- The "About the event" section on Buildathon certificate pages, like the Across the Campus ones.
-- Only empty fields are filled in, so anything written under Edit & preview is kept.
update events set
  tagline = case when tagline = '' then 'One week online, then one day to build it live' else tagline end,
  summary = case when summary = '' then
    'Studio1 Buildathon brought teams of two together for a free, hybrid hackathon in Kolkata. Teams built online from 12 to 20 December 2026, and the shortlisted teams then built and demoed their projects live at Regent Education and Research Foundation, Barrackpore on 26 December.'
    else summary end,
  sessions = case when sessions = '[]'::jsonb then
    '["Healthcare", "Retail", "Education", "Agriculture", "Developer tools", "Open innovation"]'::jsonb
    else sessions end,
  hosts = case when hosts = '[]'::jsonb then
    '[{"name": "Arindam Majumder", "role": "Co-founder, Studio1", "photo": "/hosts/arindam-majumder.webp"},
      {"name": "Indrajit Ari", "role": "Community Manager, Studio1", "photo": "/hosts/indrajit-ari.webp"},
      {"name": "Souradeep Pradhan", "role": "Designer, Studio1", "photo": "/hosts/souradeep-pradhan.webp"}]'::jsonb
    else hosts end,
  partners = case when partners = '[]'::jsonb then
    '[{"name": "Regent Education and Research Foundation", "logo": "/partners/rerf.png"}]'::jsonb
    else partners end,
  updated_at = now()
where slug = 'studio1-buildathon-regent-education-and-research-foundation-2026';
