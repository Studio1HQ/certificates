import "server-only";
import { ROLES, type Role } from "@/lib/types";

export type ImportRow = {
  email: string;
  name: string;
  checkedIn: boolean;
  approvalStatus: string | null;
  lumaGuestId: string | null;
  role: Role | null;
  award: string | null;
};

export type ParsedImport = { rows: ImportRow[]; skipped: number; format: "luma" | "generic" };

// Minimal RFC 4180 CSV parser: quoted fields, escaped quotes, CRLF.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

// Luma names often arrive all lower or upper case: give those a capital letter per word.
export function tidyName(raw: string) {
  const name = raw.replace(/\s+/g, " ").trim();
  if (name && (name === name.toLowerCase() || name === name.toUpperCase())) {
    return name.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  }
  return name;
}

// Spellings organisers use in a role column: "Top 30", "Finalist", "Runner up", "Winner", "Track winner"…
const ROLE_ALIASES: Record<string, Role> = { top_30: "finalist", top30: "finalist", top_30_finalist: "finalist", top_25: "finalist", top25: "finalist", top_25_finalist: "finalist", finalists: "finalist", runnerup: "runner_up", runners_up: "runner_up", track: "track_winner", track_winners: "track_winner", track_win: "track_winner", organiser: "organizer" };
function roleAlias(raw: string) {
  const k = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return ROLE_ALIASES[k] ?? k;
}

const TRUE = new Set(["true", "yes", "y", "1", "checked in", "checked_in"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Maps a table (first row = headers) to participants. Understands Luma's guest export
// (name, first_name, last_name, email, approval_status, checked_in_at, api_id) and plain lists.
export function mapTable(table: string[][]): ParsedImport {
  const [head, ...body] = table;
  if (!head) return { rows: [], skipped: 0, format: "generic" };
  const h = head.map((c) => c.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  const col = (...names: string[]) => names.map((n) => h.indexOf(n)).find((i) => i >= 0) ?? -1;

  const iEmail = col("email", "email_address", "e_mail");
  const iName = col("name", "full_name", "guest_name", "attendee_name");
  const iFirst = col("first_name", "firstname");
  const iLast = col("last_name", "lastname", "surname");
  const iChecked = col("checked_in_at", "checked_in", "check_in_time", "attended");
  const iApproval = col("approval_status", "status");
  const iGuest = col("api_id", "guest_id", "guest_api_id");
  const iRole = col("role");
  const iAward = col("award", "position", "prize");
  const format = col("approval_status", "api_id", "checked_in_at") >= 0 ? "luma" : "generic";

  const seen = new Map<string, ImportRow>();
  let skipped = 0;
  for (const r of body) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    const email = get(iEmail).toLowerCase();
    const name = tidyName(get(iName) || [get(iFirst), get(iLast)].filter(Boolean).join(" "));
    if (!EMAIL.test(email) || !name) {
      skipped++;
      continue;
    }
    const checkedRaw = get(iChecked);
    const checkedIn = iChecked >= 0 && checkedRaw !== "" && (h[iChecked] === "checked_in_at" || h[iChecked] === "check_in_time" || TRUE.has(checkedRaw.toLowerCase()));
    const roleRaw = roleAlias(get(iRole));
    // One row per person and role, so someone listed as Top 30 and as a winner keeps both.
    // A blank or unknown role means participant.
    seen.set(`${email}|${(ROLES as readonly string[]).includes(roleRaw) ? roleRaw : "participant"}`, {
      email,
      name,
      checkedIn,
      approvalStatus: get(iApproval).toLowerCase() || null,
      lumaGuestId: get(iGuest) || null,
      role: (ROLES as readonly string[]).includes(roleRaw) ? (roleRaw as Role) : null,
      award: get(iAward) || null,
    });
  }
  return { rows: [...seen.values()], skipped, format };
}

export async function readUpload(file: File): Promise<ParsedImport> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/node");
    const sheet = await readSheet(Buffer.from(await file.arrayBuffer()));
    return mapTable(sheet.map((row) => row.map((c) => (c instanceof Date ? c.toISOString() : c == null ? "" : String(c)))));
  }
  return mapTable(parseCsv(await file.text()));
}
