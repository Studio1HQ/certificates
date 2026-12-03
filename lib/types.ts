// Shared by server and client code: no database access here.

export type Host = { name: string; role: string; photo: string };
export type Partner = { name: string; logo: string };

export const EVENT_KINDS = ["session", "hackathon", "workshop", "meetup", "conference"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const ROLES = ["participant", "winner", "runner_up", "mentor", "judge", "speaker", "volunteer", "organizer"] as const;
export type Role = (typeof ROLES)[number];

export type EventRecord = {
  id: number;
  slug: string;
  name: string;
  kind: EventKind;
  startsOn: string; // YYYY-MM-DD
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
};

export type CertificateRecord = {
  id: string;
  name: string;
  role: Role;
  award: string | null;
  issuedAt: string;
  revokedAt: string | null;
  event: EventRecord;
};

export const ROLE_LABELS: Record<Role, string> = {
  participant: "Participant",
  winner: "Winner",
  runner_up: "Runner-up",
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
  if (role === "winner" || role === "runner_up") return "achievement";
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

// "Certificate of Participation"
export function credentialName(role: Role) {
  return `Certificate of ${KIND_TITLES[credentialKind(role)]}`;
}

// The line printed above the event name.
export function credentialLine(role: Role, award: string | null) {
  const kind = credentialKind(role);
  if (kind === "participation") return "For successfully participating in";
  if (kind === "achievement") {
    const place = award?.trim() || (role === "winner" ? "the winning position" : "a runner-up position");
    return `For securing ${place} at`;
  }
  const label = ROLE_LABELS[role];
  return `For contributing as ${/^[AEIOU]/.test(label) ? "an" : "a"} ${label} at`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}
