// Shared by server and client code: no database access here.

export type Host = { name: string; role: string; photo: string };
export type Partner = { name: string; logo: string };

export const EVENT_KINDS = ["session", "hackathon", "workshop", "meetup", "conference"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const ROLES = ["participant", "finalist", "winner", "runner_up", "track_winner", "mentor", "judge", "speaker", "volunteer", "organizer"] as const;
export type Role = (typeof ROLES)[number];

export type EventRecord = {
  id: number;
  slug: string;
  name: string;
  kind: EventKind;
  startsOn: string; // YYYY-MM-DD, or "" while the date is to be confirmed
  endsOn: string; // last day of a multi-day event (YYYY-MM-DD), or "" for a one-day event
  venue: string;
  partner: string;
  tagline: string;
  summary: string;
  description: string;
  hosts: Host[];
  sessions: string[];
  partners: Partner[];
  lumaEventId: string | null;
  eligibility: "checked_in" | "registered";
  published: boolean;
  emailSubject: string;
  emailMessage: string;
  templateId: number | null;
  showPartnerLogos: boolean;
  series: string; // e.g. "Studio1 Across the Campus"; "" for a one-off event
  edition: string; // e.g. "TMSL"
  designKey: string; // a row in certificate_designs
  registerUrl: string; // Luma registration link
  promote: boolean; // show as "upcoming" on the certificate site
};

// The college a hackathon was held at is its venue, not a collaborator. Matches "RCCIIT" to "RCCIIT, Kolkata".
export const isVenue = (event: { kind: string; venue: string }, name: string) =>
  event.kind === "hackathon" && Boolean(name.trim()) && event.venue.toLowerCase().startsWith(name.trim().toLowerCase());

// Certificate designs (rows in certificate_designs). Studio1 events use Classic; Buildathon has its own.
export const DESIGNS = [
  { key: "classic", name: "Studio1 Classic" },
  { key: "buildathon", name: "Buildathon" },
] as const;

export type DesignInfo = { key: string; name: string; description: string; events: number };

// "Studio1 Across the Campus · TMSL", or just the name for a one-off event. An edition that only
// repeats the venue is left out, because the venue is always shown next to the title.
export function eventTitle(e: Pick<EventRecord, "name" | "edition"> & { venue?: string }) {
  const repeated = e.edition.trim().toLowerCase() === (e.venue ?? "").trim().toLowerCase();
  return e.edition && !repeated ? `${e.name} · ${e.edition}` : e.name;
}

// Every event is a Studio1 event, so the sidebar leaves that word out: "Buildathon", "Across the Campus".
export function shortName(name: string) {
  return name.replace(/^studio\s*1\s+/i, "") || name;
}

export type CertificateRecord = {
  id: string;
  name: string;
  role: Role;
  award: string | null;
  issuedAt: string;
  revokedAt: string | null;
  verificationHash: string;
  event: EventRecord;
};

/* ---------- Custom templates ---------- */

export const FIELD_FONTS = ["sans", "serif", "script", "mono"] as const;
export type FieldFont = (typeof FIELD_FONTS)[number];

// A placeholder on an uploaded template. Positions and sizes are percentages of the template width/height,
// so a template renders the same at any size. (x, y) is the anchor: the vertical centre of the field,
// and its left edge, centre or right edge depending on align.
export type TemplateField = {
  id: string;
  kind: "text" | "qr";
  label: string;
  text: string; // with {tokens}
  x: number;
  y: number;
  w: number; // box width (% of template width); for QR codes, the code's size
  size: number; // font size (% of template width)
  font: FieldFont;
  weight: 400 | 500 | 700;
  color: string;
  align: "left" | "center" | "right";
  upper: boolean;
  spacing: number; // letter spacing in em
};

export type TemplateDesign = {
  id: number;
  name: string;
  width: number;
  height: number;
  fields: TemplateField[];
  imageUrl: string;
};

export const TOKENS = [
  { token: "{name}", label: "Participant name" },
  { token: "{event}", label: "Event name" },
  { token: "{event_date}", label: "Event date" },
  { token: "{issue_date}", label: "Issue date" },
  { token: "{credential}", label: "Credential" },
  { token: "{role}", label: "Role" },
  { token: "{award}", label: "Award" },
  { token: "{venue}", label: "Venue" },
  { token: "{id}", label: "Certificate ID" },
  { token: "{hash}", label: "Verification hash" },
  { token: "{verify_url}", label: "Verification link" },
] as const;

// "4F2A9C...": short, readable form of the verification hash for printing.
export function shortHash(hash: string) {
  return (hash || "").slice(0, 16).toUpperCase().replace(/(.{4})(?=.)/g, "$1-");
}

export function tokenValues(cert: CertificateRecord, verifyUrl: string): Record<string, string> {
  return {
    name: cert.name,
    event: cert.event.name,
    event_date: formatDate(cert.event.startsOn),
    issue_date: formatIssued(cert.issuedAt),
    credential: credentialName(cert.role),
    role: ROLE_LABELS[cert.role],
    award: cert.award ?? "",
    venue: cert.event.venue,
    id: cert.id,
    hash: shortHash(cert.verificationHash),
    verify_url: verifyUrl,
  };
}

export function fillTokens(text: string, values: Record<string, string>) {
  return text.replace(/\{([a-z_]+)\}/g, (m, key: string) => (key in values ? values[key] : m));
}

export const ROLE_LABELS: Record<Role, string> = {
  participant: "Participant",
  finalist: "Top 30 finalist",
  winner: "Winner",
  runner_up: "Runner-up",
  track_winner: "Track winner",
  mentor: "Mentor",
  judge: "Judge",
  speaker: "Speaker",
  volunteer: "Volunteer",
  organizer: "Organizer",
};

export const KIND_LABELS: Record<EventKind, string> = {
  session: "Session",
  hackathon: "Hackathon",
  workshop: "Workshop",
  meetup: "Meetup",
  conference: "Conference",
};

export type CredentialKind = "participation" | "achievement" | "appreciation";

export function credentialKind(role: Role): CredentialKind {
  if (role === "participant") return "participation";
  if (role === "winner" || role === "runner_up" || role === "track_winner" || role === "finalist") return "achievement";
  return "appreciation";
}

const KIND_TITLES: Record<CredentialKind, string> = {
  participation: "Participation",
  achievement: "Achievement",
  appreciation: "Appreciation",
};

// "Of Participation"
export function credentialSubtitle(role: Role) {
  return KIND_TITLES[credentialKind(role)];
}

// Letter widths in the certificates' script font (Cedarville Cursive), in hundredths of an em.
const CAPS = [71, 57, 61, 53, 55, 64, 91, 74, 72, 47, 65, 68, 136, 112, 65, 55, 63, 62, 74, 52, 107, 45, 84, 76, 100, 72];
const SMALL = [54, 52, 52, 57, 37, 50, 53, 50, 36, 28, 46, 30, 68, 46, 48, 42, 51, 45, 46, 29, 64, 54, 75, 58, 51, 66];

// Font size (in cqw) for a name printed on one line: the design's own size, or smaller when a long
// name would run past the line.
export function nameSize(name: string, size: number, line: number) {
  let ems = 0.1;
  for (const ch of name) ems += (/[A-Z]/.test(ch) ? CAPS[ch.charCodeAt(0) - 65] : /[a-z]/.test(ch) ? SMALL[ch.charCodeAt(0) - 97] : 60) / 100;
  return Math.min(size, line / ems);
}

// "Certificate of Participation"
export function credentialName(role: Role) {
  return `Certificate of ${KIND_TITLES[credentialKind(role)]}`;
}

// The line printed above the event name.
export function credentialLine(role: Role, award: string | null) {
  const kind = credentialKind(role);
  if (kind === "participation") return "For successfully participating in";
  if (role === "finalist") return "For finishing in the Top 30 at";
  if (role === "track_winner") return award?.trim() ? `For winning the ${trackName(award)} track at` : "For winning a track at";
  if (kind === "achievement") {
    const place = award?.trim() || (role === "winner" ? "the winning position" : "a runner-up position");
    return `For securing ${place} at`;
  }
  const label = ROLE_LABELS[role];
  return `For contributing as ${/^[AEIOU]/.test(label) ? "an" : "a"} ${label} at`;
}

// What a certificate is for, in a few words: "1st Place", "AI Agents track winner", "Top 30 finalist",
// "Participation". One person can hold several for the same event, and this is what tells them apart.
export function certificateFor(role: Role, award: string | null) {
  if (role === "participant") return "Participation";
  if (role === "track_winner" && award?.trim()) return `${trackName(award)} track winner`;
  if ((role === "winner" || role === "runner_up") && award?.trim()) return award.trim();
  return ROLE_LABELS[role];
}

// "AI Agents", "AI Agents track", "Track: AI Agents" -> "AI Agents"
export function trackName(award: string) {
  return award.trim().replace(/^track\s*[:\-–]\s*/i, "").replace(/\s+track$/i, "").trim();
}

export const DATE_TBC = "Date to be confirmed";

// Issue dates are timestamps; show them as the calendar date in India, where Studio1 issues them.
export function formatIssued(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return DATE_TBC;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
}

export function formatDate(iso: string | null | undefined) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return DATE_TBC;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00Z`),
  );
}
