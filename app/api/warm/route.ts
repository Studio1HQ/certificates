import { db } from "@/lib/db";

// Called when the home page opens, so the database is awake (Neon pauses idle databases)
// by the time someone submits their email.
export async function GET() {
  try {
    await db().query("select 1");
  } catch {}
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
