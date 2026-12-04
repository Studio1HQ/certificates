"use client";

import { useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/organiser/actions";
import { ActionButton, ActionForm, FileDrop, Submit } from "@/components/organiser/forms";
import { ROLES, ROLE_LABELS } from "@/lib/types";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

type Props = {
  live: boolean;
  registered: number;
  footfall: number;
  eligible: number;
  issued: number;
  emailed: number;
  mailReady: boolean;
  importAction: FormAction;
  addAction: FormAction;
  generateAction: () => Promise<FormState>;
  emailAction: () => Promise<FormState>;
  testAction: FormAction;
};

const n = (v: number) => v.toLocaleString("en-IN");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;

function Modal({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="o-modal" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="o-modal-panel">
        <header className="o-modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="o-modal-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        <div className="o-modal-body">{children}</div>
      </div>
    </dialog>
  );
}

function Stat({ label, value, note, due, action }: { label: string; value: number; note: string; due?: boolean; action?: React.ReactNode }) {
  return (
    <div className="o-sum-item">
      <span className="o-sum-label">{label}</span>
      <strong className="o-sum-value">{n(value)}</strong>
      <p className={`o-sum-note${due ? " is-due" : ""}`}>{note}</p>
      {action ? <div className="o-sum-action">{action}</div> : null}
    </div>
  );
}

const ICONS = {
  upload: "M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
  check: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.2 13.9 7 22l5-3 5 3-1.2-8.1",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 6l-10 7L2 6",
};

function Act({ icon, onClick, children, primary, disabled }: { icon: keyof typeof ICONS; onClick: () => void; children: React.ReactNode; primary?: boolean; disabled?: boolean }) {
  return (
    <button type="button" className={`o-btn o-sum-btn${primary ? " o-btn-primary" : ""}`} onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
      {children}
    </button>
  );
}

const OPEN_IMPORT = "o-open-import";

export function OpenImportButton() {
  return (
    <button type="button" className="o-btn o-btn-white" onClick={() => window.dispatchEvent(new Event(OPEN_IMPORT))}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Import attendees
    </button>
  );
}

// The event at a glance: one row of numbers, each with the single action that moves it forward.
export function EventWorkflow(p: Props) {
  const [modal, setModal] = useState<null | "import" | "generate" | "email">(null);
  const [tab, setTab] = useState<"file" | "one">("file");
  const close = () => setModal(null);
  useEffect(() => {
    const open = () => setModal("import");
    window.addEventListener(OPEN_IMPORT, open);
    return () => window.removeEventListener(OPEN_IMPORT, open);
  }, []);

  const due = Math.max(0, p.eligible - p.issued);
  const unsent = Math.max(0, p.issued - p.emailed);
  const rate = p.registered ? Math.round((p.footfall / p.registered) * 100) : 0;

  return (
    <>
      <section className="o-sum" aria-label="Event progress">
        <Stat
          label="Registered"
          value={p.registered}
          note={p.registered ? "From the Luma guest list" : "No attendees yet"}
          action={
            <Act icon="upload" onClick={() => setModal("import")}>
              Import attendees
            </Act>
          }
        />
        <Stat
          label="Attended"
          value={p.footfall}
          note={p.registered ? `${rate}% of registered` : "From Luma check-ins"}
          action={
            <Act icon="check" onClick={() => setModal("import")}>
              Import check-ins
            </Act>
          }
        />
        <Stat
          label="Certificates"
          value={p.issued}
          note={due ? `${n(due)} ready to generate` : p.issued ? "Everyone eligible has one" : "None yet"}
          due={due > 0}
          action={
            <Act icon="award" primary={due > 0} disabled={!due} onClick={() => setModal("generate")}>
              {due ? `Generate ${n(due)}` : "All generated"}
            </Act>
          }
        />
        <Stat
          label="Emailed"
          value={p.emailed}
          note={!p.mailReady ? "Email isn't set up" : unsent ? `${n(unsent)} not emailed yet` : p.emailed ? "Everyone has their link" : "Nothing to send yet"}
          action={
            <Act icon="mail" disabled={!p.issued} onClick={() => setModal("email")}>
              {unsent && p.mailReady ? `Email ${n(unsent)}` : "Email certificates"}
            </Act>
          }
        />
      </section>

      <Modal open={modal === "import"} onClose={close} title="Import attendees" subtitle="Add people to this event. Re-importing updates existing people; nobody is duplicated.">
        <div className="o-seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "file"} className={tab === "file" ? "is-on" : ""} onClick={() => setTab("file")}>
            Upload a file
          </button>
          <button type="button" role="tab" aria-selected={tab === "one"} className={tab === "one" ? "is-on" : ""} onClick={() => setTab("one")}>
            Add one person
          </button>
        </div>
        {tab === "file" ? (
          <ActionForm action={p.importAction} className="o-form" resetOnSuccess>
            <FileDrop name="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
            <ul className="o-modal-notes">
              <li>Luma: Manage → Guests → Download CSV. Check-ins come through as footfall.</li>
              <li>Any CSV or Excel file with name and email columns also works.</li>
            </ul>
            <div className="o-modal-foot">
              <button type="button" className="o-btn" onClick={close}>
                Done
              </button>
              <Submit pending="Importing…">Import attendees</Submit>
            </div>
          </ActionForm>
        ) : (
          <ActionForm action={p.addAction} className="o-form" resetOnSuccess>
            <div className="o-grid">
              <label className="o-field o-span-2">
                <span>Full name</span>
                <input className="o-input" name="name" placeholder="Aarav Sharma" required />
              </label>
              <label className="o-field o-span-2">
                <span>Email</span>
                <input className="o-input" name="email" type="email" placeholder="name@example.com" required />
              </label>
              <label className="o-field">
                <span>Role</span>
                <select className="o-select" name="role" defaultValue="participant">
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="o-field">
                <span>Award (optional)</span>
                <input className="o-input" name="award" placeholder="1st Place" />
              </label>
            </div>
            <div className="o-modal-foot">
              <button type="button" className="o-btn" onClick={close}>
                Done
              </button>
              <Submit pending="Adding…">Add person</Submit>
            </div>
          </ActionForm>
        )}
      </Modal>

      <Modal open={modal === "generate"} onClose={close} title="Generate certificates" subtitle={`${plural(due, "person qualifies", "people qualify")} and ${due === 1 ? "doesn't" : "don't"} have a certificate yet.`}>
        <ul className="o-modal-list">
          <li>
            <strong>Each person gets a certificate</strong> with a unique ID, a verification page and a QR code.
          </li>
          <li>
            <strong>{p.live ? "They can find it right away" : "They can find it once the event is live"}</strong> by entering their email on the
            certificate site.
          </li>
          <li>
            <strong>Nothing is emailed yet.</strong> You choose when to send links.
          </li>
          <li>
            <strong>You stay in control:</strong> fix names or revoke any certificate later.
          </li>
        </ul>
        <div className="o-modal-foot">
          <button type="button" className="o-btn" onClick={close}>
            Cancel
          </button>
          <ActionButton action={p.generateAction} className="o-btn o-btn-primary" pending="Generating…" disabled={!due}>
            Generate {plural(due, "certificate", "certificates")}
          </ActionButton>
        </div>
      </Modal>

      <Modal
        open={modal === "email"}
        onClose={close}
        title="Email certificates"
        subtitle={p.mailReady ? `${plural(unsent, "person", "people")} will get an email with a link to their certificate.` : "Email sending isn't set up yet."}
      >
        {p.mailReady ? (
          <>
            <ul className="o-modal-list">
              <li>
                <strong>Only people not emailed yet</strong> are included, so nobody gets it twice.
              </li>
              <li>
                <strong>Opens are tracked</strong> and show in the attendee table.
              </li>
            </ul>
            <ActionForm action={p.testAction} className="o-form o-form-inline o-modal-test">
              <input className="o-input" name="to" type="email" placeholder="Send a test to you@studio1hq.com" required />
              <Submit pending="Sending…" className="o-btn">
                Send test
              </Submit>
            </ActionForm>
            <div className="o-modal-foot">
              <button type="button" className="o-btn" onClick={close}>
                Cancel
              </button>
              <ActionButton action={p.emailAction} className="o-btn o-btn-primary" pending="Sending…" disabled={!unsent}>
                Send {plural(unsent, "email", "emails")}
              </ActionButton>
            </div>
          </>
        ) : (
          <>
            <p className="o-modal-text">
              Add <code>RESEND_API_KEY</code> and <code>EMAIL_FROM</code> to the site&apos;s settings, then restart it. Until then,
              attendees can find their certificate by entering their email on the certificate site.
            </p>
            <div className="o-modal-foot">
              <button type="button" className="o-btn" onClick={close}>
                Close
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
