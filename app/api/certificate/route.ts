import { NextResponse } from "next/server";
import { findCertificatesByEmail } from "@/lib/data";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Reply =
  | { ok: true; certificates: Awaited<ReturnType<typeof findCertificatesByEmail>> }
  | { ok: false; code: "invalid" | "not_found" | "unavailable"; error: string };

const reply = (body: Reply, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return reply({ ok: false, code: "invalid", error: "Enter the email address you registered with." }, 400);
  }
  if (!EMAIL.test(email)) {
    return reply({ ok: false, code: "invalid", error: "Enter a valid email address, like name@example.com." }, 400);
  }

  try {
    const certificates = await findCertificatesByEmail(email);
    if (!certificates.length) {
      return reply({ ok: false, code: "not_found", error: "No certificate found for this email." }, 404);
    }
    return reply({ ok: true, certificates }, 200);
  } catch (err) {
    console.error("Certificate lookup failed", err);
    return reply(
      { ok: false, code: "unavailable", error: "Certificate lookup is temporarily unavailable. Please try again in a few minutes." },
      503,
    );
  }
}
