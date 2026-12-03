"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Certificate } from "@/components/Certificate";
import { ROLES, ROLE_LABELS, credentialName, type CertificateRecord, type EventRecord, type Role, type TemplateDesign } from "@/lib/types";

export type PreviewPerson = { id: number; name: string; email: string; role: Role; award: string | null; certificateId: string | null };

// Live preview of the certificate, redrawn as the event form changes.
// Organisers can preview with a sample name or with a real attendee from the database.
export function CertificatePreview({
  event,
  people = [],
  template = null,
}: {
  event: EventRecord;
  people?: PreviewPerson[];
  template?: TemplateDesign | null;
}) {
  const first = people[0];
  const [personId, setPersonId] = useState<number | "sample">(first ? first.id : "sample");
  const [name, setName] = useState(first?.name ?? "Aarav Sharma");
  const [role, setRole] = useState<Role>(first?.role ?? "participant");
  const [award, setAward] = useState(first?.award ?? "1st Place");
  const [qr, setQr] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const person = personId === "sample" ? null : people.find((p) => p.id === personId) ?? null;
  const year = /^\d{4}/.test(event.startsOn) ? event.startsOn.slice(0, 4) : String(new Date().getFullYear());
  const id = person?.certificateId ?? `S1-${year}-0001`;

  function pick(value: string) {
    if (value === "sample") {
      setPersonId("sample");
      setName("Aarav Sharma");
      setRole("participant");
      setAward("1st Place");
      return;
    }
    const p = people.find((x) => x.id === Number(value));
    if (!p) return;
    setPersonId(p.id);
    setName(p.name);
    setRole(p.role);
    setAward(p.award ?? "1st Place");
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
    award: role === "winner" || role === "runner_up" ? award : null,
    issuedAt: new Date().toISOString(),
    revokedAt: null,
    verificationHash: "4f2a9c7e1b3d5a60c8e2f9147d6b0a35",
    event: { ...event, name: event.name || "Event name" },
    template,
  };

  return (
    <section className="o-card o-preview">
      <header className="o-card-head o-preview-head">
        <div>
          <h2>Certificate preview</h2>
          <p>Updates as you edit. {credentialName(role)}.</p>
        </div>
        <span className="o-pill o-pill-blue">Live</span>
      </header>

      <div className="o-preview-frame">
        <Certificate cert={cert} qrSvg={qr} verifyUrl={`${origin}/certificate/${id}`} />
      </div>

      <div className="o-preview-controls">
        <label className="o-field o-span-2">
          <span>Preview with</span>
          <select className="o-select" value={String(personId)} onChange={(e) => pick(e.target.value)}>
            <option value="sample">Sample name</option>
            {people.length ? (
              <optgroup label={`Attendees (${people.length})`}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.email}
                    {p.certificateId ? ` · ${p.certificateId}` : ""}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </label>
        <label className="o-field">
          <span>Preview name</span>
          <input className="o-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Recipient name" />
        </label>
        <label className="o-field">
          <span>Preview as</span>
          <select className="o-select" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        {role === "winner" || role === "runner_up" ? (
          <label className="o-field o-span-2">
            <span>Award</span>
            <input className="o-input" value={award} onChange={(e) => setAward(e.target.value)} placeholder="e.g. 1st Place" />
          </label>
        ) : null}
      </div>
      <p className="o-note">
        {person?.certificateId
          ? `Showing ${person.name}'s real certificate ID and QR code.`
          : person
            ? `${person.name} doesn't have a certificate yet, so a sample ID and QR code are shown.`
            : "The preview uses a sample ID and QR code. Real certificates get their own when generated."}
      </p>
    </section>
  );
}
