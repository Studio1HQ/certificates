// One-off: moves the first event and data/recipients.json into the database,
// keeping existing certificate IDs so printed QR codes keep working.
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";

process.loadEnvFile?.(".env.local");
const sql = neon(process.env.DATABASE_URL);

const [event] = await sql`
  insert into events (slug, name, kind, starts_on, venue, partner, tagline, summary, description, hosts, sessions, partners, eligibility, published)
  values (
    'studio1-across-the-campus-rcciit-2026',
    'Studio1 Across the Campus',
    'session',
    '2026-12-02',
    'RCCIIT, Kolkata',
    'RCCIIT ACM Student Chapter',
    'AI, open-source models & what''s next in tech',
    'Studio1 Across the Campus brought builders and students together at RCCIIT, Kolkata for a hands-on session on AI, open-source models and what comes next in tech. Run in partnership with the RCCIIT ACM Student Chapter, the session walked participants through building voice agents from first principles and assembling their own Siri-style assistant.',
    'A campus session on AI, open-source models and what''s next in tech, hosted by Studio1 in partnership with the RCCIIT ACM Student Chapter at RCCIIT, Kolkata. Your active participation and curiosity contributed to the success of this event.',
    ${JSON.stringify([
      { name: "Arindam Majumder", role: "Co-founder, Studio1", photo: "/hosts/arindam-majumder.webp" },
      { name: "Indrajit Ari", role: "Community Manager, Studio1", photo: "/hosts/indrajit-ari.webp" },
    ])}::jsonb,
    ${JSON.stringify(["Voice Agents 101", "Build Your Own Siri"])}::jsonb,
    ${JSON.stringify([
      { name: "RCCIIT ACM Student Chapter", logo: "/partners/rccacm.png" },
      { name: "RCCIIT", logo: "/partners/rcciit.png" },
    ])}::jsonb,
    'checked_in',
    true
  )
  on conflict (slug) do update set updated_at = now()
  returning id`;
console.log("event", event.id);

const file = "data/recipients.json";
const rows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
let max = 0;
for (const r of rows) {
  const [p] = await sql`
    insert into participants (event_id, email, name, checked_in, source)
    values (${event.id}, ${r.email.trim().toLowerCase()}, ${r.name}, true, 'manual')
    on conflict (event_id, email) do update set name = excluded.name
    returning id`;
  await sql`insert into certificates (id, participant_id, name) values (${r.id}, ${p.id}, ${r.name}) on conflict (id) do nothing`;
  const n = Number(r.id.split("-").pop());
  if (n > max) max = n;
}
await sql`insert into certificate_counters (year, last) values (2026, ${max})
          on conflict (year) do update set last = greatest(certificate_counters.last, excluded.last)`;
console.log("imported", rows.length, "certificate(s); 2026 counter at", max);
