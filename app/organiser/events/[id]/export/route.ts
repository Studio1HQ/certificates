import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin-auth";
import { getEvent, listParticipants } from "@/lib/data";
import { getOrigin } from "@/lib/site";
import { credentialName, ROLE_LABELS } from "@/lib/types";

const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value))) return new Response("Not found", { status: 404 });
  const id = Number((await params).id);
  const event = await getEvent(id);
  if (!event) return new Response("Not found", { status: 404 });
  const { rows } = await listParticipants(id, "", 1000000);
  const origin = await getOrigin();

  const header = ["Name", "Email", "Role", "Award", "Checked in", "Credential", "Certificate ID", "Certificate URL", "Status", "Email"];
  const body = rows.map((p) =>
    [
      p.name,
      p.email,
      ROLE_LABELS[p.role],
      p.award ?? "",
      p.checkedIn ? "Yes" : "No",
      p.certificateId ? credentialName(p.role) : "",
      p.certificateId ?? "",
      p.certificateId ? `${origin}/certificate/${p.certificateId}` : "",
      p.certificateId ? (p.revoked ? "Revoked" : "Valid") : p.eligible ? "Due" : "Not eligible",
      p.emailStatus === "sent" ? (p.opened ? "Opened" : "Sent") : p.emailStatus === "failed" ? "Failed" : "",
    ]
      .map(cell)
      .join(","),
  );

  return new Response("﻿" + [header.join(","), ...body].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-certificates.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
