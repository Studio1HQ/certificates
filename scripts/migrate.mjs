// Applies SQL files in db/migrations in order, once each.
// Uses the direct (non-pooled) connection, as Neon recommends for schema changes.
import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";
import { neon, neonConfig } from "@neondatabase/serverless";
import { Agent, fetch as undiciFetch } from "undici";

// Some networks' DNS return only IPv6 addresses for Neon, which they then can't reach.
// If the normal lookup fails or gives no IPv4 address, ask Cloudflare's DNS over HTTPS instead.
async function ipv4ViaDoh(hostname) {
  const res = await fetch(`https://1.1.1.1/dns-query?name=${encodeURIComponent(hostname)}&type=A`, { headers: { accept: "application/dns-json" } });
  const ip = (await res.json()).Answer?.find((a) => a.type === 1)?.data;
  if (!ip) throw new Error(`No IPv4 address found for ${hostname}`);
  return ip;
}
const lookup = (hostname, options, callback) => {
  dns.lookup(hostname, { family: 4 }, (err, address) => {
    if (!err && address) return callback(null, options?.all ? [{ address, family: 4 }] : address, 4);
    ipv4ViaDoh(hostname).then(
      (ip) => callback(null, options?.all ? [{ address: ip, family: 4 }] : ip, 4),
      (e) => callback(e),
    );
  });
};
const dispatcher = new Agent({ connect: { lookup } });
neonConfig.fetchFunction = (input, init) => undiciFetch(input, { ...init, dispatcher });

process.loadEnvFile?.(".env.local");
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL?.replace("-pooler.", ".");
if (!url) throw new Error("Set DATABASE_URL in .env.local");
const sql = neon(url);

await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
const dir = path.join(process.cwd(), "db", "migrations");

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  const body = fs.readFileSync(path.join(dir, file), "utf8");
  const statements = body
    .split(/;\s*$/m)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
  await sql.transaction([
    ...statements.map((s) => sql.query(s)),
    sql`insert into schema_migrations (name) values (${file})`,
  ]);
  console.log("applied", file);
}
console.log("database is up to date");
