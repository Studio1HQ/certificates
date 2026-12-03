import fs from "node:fs";
import path from "node:path";

export type Recipient = {
  email: string;
  name: string;
  id: string;
  place: string;
  date: string;
  presented: string;
  detail: string;
};

// Recipient records hold attendees' email addresses, so they are never committed.
// They come from the RECIPIENTS_JSON environment variable or data/recipients.json,
// falling back to the sample in data/recipients.example.json.
function load(): Recipient[] {
  if (process.env.RECIPIENTS_JSON) return JSON.parse(process.env.RECIPIENTS_JSON) as Recipient[];
  for (const file of ["recipients.json", "recipients.example.json"]) {
    const full = path.join(process.cwd(), "data", file);
    if (fs.existsSync(full)) return JSON.parse(fs.readFileSync(full, "utf8")) as Recipient[];
  }
  return [];
}

let cache: Recipient[] | null = null;
const list = () => (cache ??= load());

export function findRecipient(email: string): Recipient | undefined {
  const key = email.trim().toLowerCase();
  if (!key) return undefined;
  return list().find((row) => row.email.toLowerCase() === key);
}

export function findById(id: string): Recipient | undefined {
  const key = decodeURIComponent(id).trim().toUpperCase();
  if (!key) return undefined;
  return list().find((row) => row.id.toUpperCase() === key);
}
