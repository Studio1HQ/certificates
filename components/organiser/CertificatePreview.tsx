"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Certificate } from "@/components/Certificate";
import { ROLES, ROLE_LABELS, certificateFor, credentialName, type CertificateRecord, type EventRecord, type Role } from "@/lib/types";

export type PreviewPerson = { id: number; name: string; email: string; role: Role; award: string | null; certificateId: string | null };

const SAMPLE_AWARD: Partial<Record<Role, string>> = { winner: "1st Place", runner_up: "2nd Place", track_winner: "AI Agents" };

// Live preview of the certificate, redrawn as the event form changes.
// Organisers can preview with a sample name or with a real attendee from the database.
export function CertificatePreview({
  event,
  people = [],
}: {
  event: EventRecord;
  people?: PreviewPerson[];
}) {
  const first = people[0];
  const [personId, setPersonId] = useState<number | "sample">(first ? first.id : "sample");
  const [name, setName] = useState(first?.name ?? "Aarav Sharma");
  const [role, setRole] = useState<Role>(first?.role ?? "participant");
  const [award, setAward] = useState(first?.award ?? "");
  const [qr, setQr] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const person = personId === "sample" ? null : people.find((p) => p.id === personId) ?? null;
  // One entry per person; what they hold is chosen with the certificate drop-down.
  const names = people.filter((p, i) => people.findIndex((x) => x.email === p.email) === i);
  const held = person ? people.filter((p) => p.email === person.email) : [];
  const rest = ROLES.filter((r) => !held.some((h) => h.role === r));
  const year = /^\d{4}/.test(event.startsOn) ? event.startsOn.slice(0, 4) : String(new Date().getFullYear());
  const real = person?.role === role ? person : null; // showing a certificate they really hold, not a try-out
  const id = real?.certificateId ?? `S1-${year}-0001`;

  function pick(value: string) {
    if (value === "sample") {
      setPersonId("sample");
      setName("Aarav Sharma");
      return;
    }
    const p = people.find((x) => x.id === Number(value));
    if (!p) return;
    setPersonId(p.id);
    setName(p.name);
    setRole(p.role);
    setAward(p.award ?? SAMPLE_AWARD[p.role] ?? "");
  }

  function showAs(next: Role) {
    const own = held.find((p) => p.role === next);
    if (own) return pick(String(own.id));
    setRole(next);
    setAward(SAMPLE_AWARD[next] ?? "");
  }

  useEffect(() => {
    QRCode.toString(`${window.location.origin}/certificate/${id}`, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 0,
      color: { dark: "#111111", light: "#00000000" },
    })
      .then(setQr)
      .catch(() => setQr(""));
  }, [id]);

  const cert: CertificateRecord = {
    id,
    name: name.trim() || "Recipient Name",
    role,
    award: role === "winner" || role === "runner_up" || role === "track_winner" ? award : null,
    issuedAt: new Date().toISOString(),
    revokedAt: null,
    verificationHash: "4f2a9c7e1b3d5a60c8e2f9147d6b0a35",
    event: { ...event, name: event.name || "Event name" },
  };

  return (
    <section className="o-card o-preview">
      <header className="o-card-head o-card-pick">
        <div>
          <h2>Certificate preview</h2>
          <p>{credentialName(role)}. Updates as you edit.</p>
        </div>
        <select className="o-select o-select-pick" aria-label="Certificate to preview" value={role} onChange={(e) => showAs(e.target.value as Role)}>
          {held.length ? (
            <optgroup label="Their certificates">
              {held.map((p) => (
                <option key={p.role} value={p.role}>
                  {certificateFor(p.role, p.award)}
                </option>
              ))}
            </optgroup>
          ) : null}
          <optgroup label={held.length ? "Try another" : "Preview as"}>
            {rest.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </optgroup>
        </select>
      </header>

      <div className="o-preview-frame">
        <Certificate cert={cert} qrSvg={qr} verifyUrl={`${origin}/certificate/${id}`} />
      </div>

      <div className="o-grid">
        <label className="o-field o-span-2">
          <span>Preview with</span>
          <select className="o-select" value={person ? String(names.find((p) => p.email === person.email)?.id) : "sample"} onChange={(e) => pick(e.target.value)}>
            <option value="sample">Sample name</option>
            {people.length ? (
              <optgroup label={`Attendees (${names.length})`}>
                {names.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.email}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </label>
        <label className="o-field o-span-2">
          <span>Preview name</span>
          <input className="o-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Recipient name" />
        </label>
        {role === "winner" || role === "runner_up" || role === "track_winner" ? (
          <label className="o-field o-span-2">
            <span>{role === "track_winner" ? "Track" : "Award"}</span>
            <input className="o-input" value={award} onChange={(e) => setAward(e.target.value)} placeholder={role === "track_winner" ? "e.g. AI Agents" : "e.g. 1st Place"} />
          </label>
        ) : null}
      </div>
      <p className="o-hint">
        {real?.certificateId
          ? `Showing ${real.name}'s real certificate ID and QR code.`
          : person
            ? `${person.name} doesn't have this certificate, so a sample ID and QR code are shown.`
            : "The preview uses a sample ID and QR code. Real certificates get their own when generated."}
      </p>
    </section>
  );
}
