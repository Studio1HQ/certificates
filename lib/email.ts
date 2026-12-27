import "server-only";
import { certificateFor, credentialKind, credentialName, formatDate, type EventRecord, type Role } from "@/lib/types";

// Certificate emails are sent through Resend (https://resend.com) when RESEND_API_KEY and
// EMAIL_FROM are set, e.g. EMAIL_FROM="Studio1 <certificates@your-domain.com>".

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export type Recipient = { certificateId: string; email: string; name: string; role: Role; award: string | null; token: string };

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function defaultSubject(event: EventRecord) {
  return `Your certificate for ${event.name}`;
}

export function defaultMessage(event: EventRecord) {
  return `Thank you for being part of ${event.name}${event.venue ? ` at ${event.venue}` : ""}. Your certificate is ready to view, download and share.`;
}

export function renderEmail(event: EventRecord, r: Recipient, origin: string) {
  const first = r.name.split(" ")[0];
  const url = `${origin}/certificate/${r.certificateId}?utm_source=email`;
  const pixel = `${origin}/api/open/${r.token}`;
  const message = (event.emailMessage || defaultMessage(event)).replace(/\{name\}/g, first).replace(/\{event\}/g, event.name);
  // Winners get an email for each certificate, so each one says what it's for.
  const credential = credentialKind(r.role) === "achievement" ? `${credentialName(r.role)} · ${certificateFor(r.role, r.award)}` : credentialName(r.role);
  const subject = (event.emailSubject || defaultSubject(event)).replace(/\{name\}/g, first).replace(/\{event\}/g, event.name);

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111111;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">Your ${esc(credential)} from Studio1 is ready.</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;">
<tr><td style="padding:28px 32px 0;">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="vertical-align:middle;"><img src="${origin}/email-logo.png" width="28" height="28" alt="" style="display:block;border:0;border-radius:6px;"></td>
    <td style="vertical-align:middle;padding-left:10px;font-size:16px;letter-spacing:-0.02em;"><strong>Studio1</strong> <span style="color:#57534e;">Certification</span></td>
  </tr></table>
</td></tr>
<tr><td style="padding:28px 32px 8px;">
  <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#ea580c;font-weight:600;">${esc(credential)}</p>
  <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;letter-spacing:-0.03em;font-weight:600;">Hi ${esc(first)}, your certificate is ready</h1>
  <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#3f3f46;">${esc(message)}</p>
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:12px;background:#2563eb;">
    <a href="${url}" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:12px;">View your certificate</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:24px 32px 28px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f4f4f5;">
    <tr><td style="padding-top:18px;font-size:13px;line-height:1.7;color:#71717a;">
      <strong style="color:#27272a;">${esc(event.name)}</strong><br>
      ${[event.startsOn ? esc(formatDate(event.startsOn)) : "", esc(event.venue)].filter(Boolean).join(" · ")}<br>
      Certificate ID: <span style="font-family:Menlo,Consolas,monospace;color:#27272a;">${esc(r.certificateId)}</span>
    </td></tr>
  </table>
</td></tr>
</table>
<p style="max-width:560px;margin:18px auto 0;font-size:12px;line-height:1.6;color:#a1a1aa;text-align:center;">
  You're receiving this because you took part in a Studio1 event.<br>Download it as a PDF or image, or share it on LinkedIn from your certificate page.
</p>
<img src="${pixel}" width="1" height="1" alt="" style="display:block;border:0;">
</td></tr></table>
</body></html>`;

  const text = `Hi ${first},

${message}

View your certificate: ${url}

${event.name}
${[event.startsOn ? formatDate(event.startsOn) : "", event.venue].filter(Boolean).join(" · ")}
Certificate ID: ${r.certificateId}

— Studio1`;

  return { subject, html, text };
}

type SendResult = { certificateId: string; ok: boolean; error?: string };

// Sends in batches of up to 100, Resend's batch limit.
export async function sendCertificateEmails(event: EventRecord, list: Recipient[], origin: string): Promise<SendResult[]> {
  const results: SendResult[] = [];
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    const payload = chunk.map((r) => {
      const { subject, html, text } = renderEmail(event, r, origin);
      return { from: process.env.EMAIL_FROM, to: [r.email], subject, html, text };
    });
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const detail = await res.text();
        chunk.forEach((r) => results.push({ certificateId: r.certificateId, ok: false, error: `${res.status} ${detail}`.slice(0, 300) }));
      } else chunk.forEach((r) => results.push({ certificateId: r.certificateId, ok: true }));
    } catch (err) {
      chunk.forEach((r) => results.push({ certificateId: r.certificateId, ok: false, error: String(err).slice(0, 300) }));
    }
  }
  return results;
}
