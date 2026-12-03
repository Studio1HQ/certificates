import { NextResponse } from "next/server";
import { findRecipient } from "@/lib/recipients";

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email : "";
  } catch {
    return NextResponse.json({ ok: false, error: "Send an email address." }, { status: 400 });
  }

  const recipient = findRecipient(email);
  if (!recipient) {
    return NextResponse.json(
      { ok: false, error: "No certificate is on file for that email." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, certificate: recipient });
}
