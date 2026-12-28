"use client";

import { useState } from "react";
import { saveEvent } from "@/app/organiser/actions";
import { CertificatePreview, type PreviewPerson } from "@/components/organiser/CertificatePreview";
import { ActionForm, Submit } from "@/components/organiser/forms";
import { DESIGNS, EVENT_KINDS, KIND_LABELS, type EventKind, type EventRecord } from "@/lib/types";

const BLANK: EventRecord = {
  id: 0,
  slug: "",
  name: "",
  kind: "session",
  startsOn: "",
  endsOn: "",
  venue: "",
  partner: "",
  tagline: "",
  summary: "",
  description: "",
  hosts: [],
  sessions: [],
  partners: [],
  lumaEventId: null,
  eligibility: "checked_in",
  published: false,
  emailSubject: "",
  emailMessage: "",
  templateId: null,
  showPartnerLogos: false,
  series: "",
  edition: "",
  designKey: "classic",
  registerUrl: "",
  promote: true,
};

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

// Reads the form as it is now, for the live preview.
function readDraft(form: HTMLFormElement, base: EventRecord): EventRecord {
  const d = new FormData(form);
  const str = (k: string) => String(d.get(k) ?? "").trim();
  return {
    ...base,
    name: str("name"),
    kind: (str("kind") || "session") as EventKind,
    startsOn: str("starts_on"),
    endsOn: str("ends_on"),
    venue: str("venue"),
    partner: str("partner"),
    tagline: str("tagline"),
    summary: str("summary"),
    description: str("description"),
    designKey: str("design_key") || base.designKey,
    series: str("series"),
    edition: str("edition"),
    showPartnerLogos: d.get("show_partner_logos") === "on",
    partners: lines(d.get("partners"))
      .map((l) => {
        const [name = "", logo = ""] = l.split("|").map((x) => x.trim());
        return { name, logo };
      })
      .filter((p) => p.name && p.logo),
  };
}

// Opens the group a wrong field is in, then points at the field once the group has slid open.
function reveal(e: React.FormEvent<HTMLDetailsElement>) {
  const group = e.currentTarget;
  const field = e.target as HTMLInputElement;
  if (group.open) return;
  group.open = true;
  if (field.form?.querySelector(":is(input, select, textarea):invalid") !== field) return;
  setTimeout(() => {
    field.focus();
    field.reportValidity();
  }, 280);
}

// A group of fields that opens on a click. If one of them needs fixing when the form is saved, the group
// opens by itself, because the browser can't point at a field that's hidden.
function Fold({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <details className="o-card o-fold" onInvalidCapture={reveal}>
      <summary>
        <span>
          <strong>{title}</strong>
          <small>{note}</small>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      {children}
    </details>
  );
}

export function EventForm({ event, people = [] }: { event?: EventRecord; people?: PreviewPerson[] }) {
  const e = event;
  const [draft, setDraft] = useState<EventRecord>(event ?? BLANK);

  return (
    <div className="o-editor">
      <ActionForm
        action={saveEvent}
        onEdit={(form) => setDraft(readDraft(form, event ?? BLANK))}
        footer={
          <div className="o-form-foot o-savebar">
            <Submit pending="Saving…">{e ? "Save changes" : "Create event"}</Submit>
          </div>
        }
      >
        {e ? <input type="hidden" name="id" value={e.id} /> : null}

        <section className="o-card">
          <header className="o-card-head">
            <h2>Event</h2>
            <p>Change these any time: every certificate updates by itself.</p>
          </header>
          <div className="o-grid">
            <label className="o-field o-span-2">
              <span>Event name</span>
              <input className="o-input" name="name" defaultValue={e?.name} placeholder="Studio1 Hackathon" required />
            </label>
            <label className="o-field">
              <span>Type</span>
              <select className="o-select" name="kind" defaultValue={e?.kind ?? "session"}>
                {EVENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="o-field">
              <span>Date (optional)</span>
              <input className="o-input" type="date" name="starts_on" defaultValue={e?.startsOn} />
            </label>
            <label className="o-field">
              <span>End date (multi-day events)</span>
              <input className="o-input" type="date" name="ends_on" defaultValue={e?.endsOn} />
            </label>
            <label className="o-field">
              <span>Certificate design</span>
              <select className="o-select" name="design_key" defaultValue={e?.designKey ?? "classic"}>
                {DESIGNS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="o-field">
              <span>Venue</span>
              <input className="o-input" name="venue" defaultValue={e?.venue} placeholder="RCCIIT, Kolkata" />
            </label>
            <label className="o-field">
              <span>In collaboration with</span>
              <input className="o-input" name="partner" defaultValue={e?.partner} placeholder="RCCIIT ACM Student Chapter" />
            </label>
          </div>
        </section>

        <Fold title="Text and series" note="Wording on the certificate, and what people read about the event">
          <div className="o-grid">
            <label className="o-field">
              <span>Series (optional)</span>
              <input className="o-input" name="series" defaultValue={e?.series} placeholder="Studio1 Across the Campus" list="o-series-list" />
            </label>
            <label className="o-field">
              <span>Edition / campus (optional)</span>
              <input className="o-input" name="edition" defaultValue={e?.edition} placeholder="TMSL" />
            </label>
            <label className="o-field o-span-2">
              <span>Tagline</span>
              <input className="o-input" name="tagline" defaultValue={e?.tagline} placeholder="AI, open-source models & what's next in tech" />
            </label>
            <label className="o-field o-span-2">
              <span>Text on the certificate</span>
              <textarea className="o-input" name="description" rows={3} defaultValue={e?.description} placeholder="A short paragraph under the event name." />
            </label>
            <label className="o-field o-span-2">
              <span>About the event</span>
              <textarea className="o-input" name="summary" rows={4} defaultValue={e?.summary} placeholder="Shown on the verification page." />
            </label>
          </div>
        </Fold>

        <Fold title="People and partners" note="Hosts, sessions and logos">
          <p className="o-hint o-fold-hint">One per line. Images can be a path in /public or a full URL.</p>
          <div className="o-grid">
            <label className="o-field o-span-2">
              <span>Hosts (name | role | photo)</span>
              <textarea
                className="o-input"
                name="hosts"
                rows={3}
                defaultValue={e?.hosts.map((h) => [h.name, h.role, h.photo].join(" | ")).join("\n")}
                placeholder="Arindam Majumder | Co-founder, Studio1 | /hosts/arindam-majumder.webp"
              />
            </label>
            <label className="o-field">
              <span>Sessions or hackathon themes</span>
              <textarea className="o-input" name="sessions" rows={3} defaultValue={e?.sessions.join("\n")} placeholder="Voice Agents 101" />
            </label>
            <label className="o-field">
              <span>Partner logos (name | logo)</span>
              <textarea
                className="o-input"
                name="partners"
                rows={3}
                defaultValue={e?.partners.map((p) => [p.name, p.logo].join(" | ")).join("\n")}
                placeholder="RCCIIT | /partners/rcciit.png"
              />
            </label>
          </div>
        </Fold>

        <Fold title="Certificates" note="Who gets one, and the link to register">
          <div className="o-grid">
            <fieldset className="o-field o-span-2 o-radios">
              <span>Who gets a certificate</span>
              <label>
                <input type="radio" name="eligibility" value="checked_in" defaultChecked={(e?.eligibility ?? "checked_in") === "checked_in"} />
                <strong>Checked-in guests</strong>
                <small>Only people checked in on Luma, plus winners, mentors, judges and others you add by hand.</small>
              </label>
              <label>
                <input type="radio" name="eligibility" value="registered" defaultChecked={e?.eligibility === "registered"} />
                <strong>Everyone approved</strong>
                <small>Every approved registration, whether or not they checked in.</small>
              </label>
            </fieldset>
            <label className="o-field o-span-2">
              <span>Luma registration link</span>
              <input className="o-input" type="url" name="register_url" defaultValue={e?.registerUrl} placeholder="https://luma.com/…" />
            </label>
            <label className="o-toggle-row o-span-2">
              <span>
                <strong>Show as upcoming on the certificate site</strong>
                <small>
                  A ticket on the home page invites visitors to the event, until it ends. While a multi-day event is running it reads &ldquo;Happening
                  now&rdquo;.
                </small>
              </span>
              <input type="checkbox" role="switch" className="o-switch-input" name="promote" defaultChecked={e?.promote ?? true} />
            </label>
            <label className="o-field">
              <span>Luma event ID (optional)</span>
              <input className="o-input" name="luma_event_id" defaultValue={e?.lumaEventId ?? ""} placeholder="evt-…" />
            </label>
            <label className="o-field">
              <span>URL name</span>
              <input className="o-input" name="slug" defaultValue={e?.slug} placeholder="Generated from the name" />
            </label>
            <label className="o-toggle-row o-span-2">
              <span>
                <strong>Show partner logos on certificates</strong>
                <small>Off by default: certificates carry Studio1 branding only. Partner logos still appear on the verification page.</small>
              </span>
              <input type="checkbox" role="switch" className="o-switch-input" name="show_partner_logos" defaultChecked={e?.showPartnerLogos ?? false} />
            </label>
            {e ? null : (
              <label className="o-toggle-row o-span-2">
                <span>
                  <strong>Make it live now</strong>
                  <small>Attendees can find their certificates on the site. You can also do this later.</small>
                </span>
                <input type="checkbox" role="switch" className="o-switch-input" name="published" />
              </label>
            )}
          </div>
        </Fold>

        <Fold title="Email" note="The message people get with their certificate">
          <p className="o-hint o-fold-hint">
            Leave blank for the default. Use <code>{"{name}"}</code> for the first name and <code>{"{event}"}</code> for the event.
          </p>
          <div className="o-grid">
            <label className="o-field o-span-2">
              <span>Subject</span>
              <input className="o-input" name="email_subject" defaultValue={e?.emailSubject} placeholder="Your certificate for {event}" />
            </label>
            <label className="o-field o-span-2">
              <span>Message</span>
              <textarea
                className="o-input"
                name="email_message"
                rows={3}
                defaultValue={e?.emailMessage}
                placeholder="Thank you for being part of {event}. Your certificate is ready to view, download and share."
              />
            </label>
          </div>
        </Fold>
      </ActionForm>
      <aside className="o-editor-side">
        <CertificatePreview event={draft} people={people} />
      </aside>
    </div>
  );
}
