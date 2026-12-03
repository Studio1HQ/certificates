import { NextResponse } from "next/server";
import { findCertificatesByEmail } from "@/lib/data";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return NextResponse.json({ ok: false, error: "Send an email address." }, { status: 400 });
  }
  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });

  const certificates = await findCertificatesByEmail(email);
  if (!certificates.length) {
    return NextResponse.json({ ok: false, error: "No certificate is on file for that email." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, certificates });
}
