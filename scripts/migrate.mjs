// Applies SQL files in db/migrations in order, once each.
// Uses the direct (non-pooled) connection, as Neon recommends for schema changes.
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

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
