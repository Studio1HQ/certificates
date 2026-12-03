"use client";

import { useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/organiser/actions";
import { ActionButton, ActionForm, FileDrop, Submit } from "@/components/organiser/forms";
import { ROLES, ROLE_LABELS } from "@/lib/types";
import { Avatar } from "@/components/organiser/AttendeeTable";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

type Props = {
  live: boolean;
  registered: number;
  footfall: number;
  eligible: number;
  issued: number;
  emailed: number;
  faces: string[];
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

function Step({
  index,
  done,
  title,
  hint,
  detail,
  action,
}: {
  index: number;
  done: boolean;
  title: string;
  hint: string;
  detail: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <li className={`o-wf-step${done ? " is-done" : ""}`}>
      <div className="o-wf-top">
        <span className="o-wf-dot" aria-hidden="true">
          {done ? (
            <svg viewBox="0 0 24 24">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            index
          )}
        </span>
        <strong>{title}</strong>
        <span className={`o-wf-state${done ? " is-done" : ""}`}>{done ? "Done" : "To do"}</span>
      </div>
      <p className="o-wf-hint">{hint}</p>
      {action ? <div className="o-wf-action">{action}</div> : null}
    </li>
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

// The event's workflow: import → footfall → generate → email, each with a clear next step.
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
      <section className="o-bento" aria-label="Event numbers">
        <article className="o-bento-hero">
          <div className="o-bento-top">
            <span>Footfall</span>
            {p.registered ? <em>{rate}% attended</em> : null}
          </div>
          <div className="o-bento-row">
            <strong className="o-bento-big">{n(p.footfall)}</strong>
            <div className="o-bento-faces" aria-hidden="true">
              {p.faces.slice(0, 5).map((name, i) => (
                <span key={name + i} className="o-face" style={{ zIndex: 10 - i }}>
                  <Avatar name={name} size={36} />
                </span>
              ))}
              {p.footfall > 5 ? <span className="o-face o-face-more">+{n(p.footfall - 5)}</span> : null}
            </div>
          </div>
          <p>{p.registered ? `of ${plural(p.registered, "person", "people")} registered` : "No attendees yet"}</p>
        </article>
        <article className="o-bento-card">
          <span>Registered</span>
          <strong>{n(p.registered)}</strong>
          <p>From the Luma guest list</p>
        </article>
        <article className="o-bento-card">
          <span>Certificates issued</span>
          <strong>{n(p.issued)}</strong>
          <p>{due ? <em className="is-due">{n(due)} ready to generate</em> : p.issued ? "Everyone eligible has one" : "None yet"}</p>
        </article>
        <article className="o-bento-card">
          <span>Emailed</span>
          <strong>{n(p.emailed)}</strong>
          <p>{p.mailReady ? (unsent ? `${n(unsent)} not emailed yet` : "Everyone has their link") : "Email isn't set up yet"}</p>
        </article>
      </section>

      <ol className="o-wf">
        <Step
          index={1}
          done={p.registered > 0}
          title="Attendees"
          hint="Upload the Luma export, or add people one by one."
          detail={p.registered ? `${plural(p.registered, "person", "people")} registered` : "Import your Luma guest list"}
          action={
            <button type="button" className="o-btn o-btn-sm" onClick={() => setModal("import")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              </svg>
              Import
            </button>
          }
        />
        <Step
          index={2}
          done={p.footfall > 0}
          title="Footfall"
          action={
            <button type="button" className="o-btn o-btn-sm" onClick={() => setModal("import")}>
              Import check-ins
            </button>
          }
          hint="From Luma check-ins, or switch it on in the table."
          detail={p.registered ? `${n(p.footfall)} checked in${p.registered ? ` · ${rate}%` : ""}` : "Check-ins come from the import or the table"}
        />
        <Step
          index={3}
          done={p.issued > 0 && due === 0}
          title="Certificates"
          hint="A verifiable certificate for everyone who attended."
          detail={due ? `${plural(due, "certificate", "certificates")} ready to generate` : p.issued ? `${n(p.issued)} issued` : "Generated for everyone who qualifies"}
          action={
            <button type="button" className={`o-btn o-btn-sm${due ? " o-btn-primary" : ""}`} onClick={() => setModal("generate")} disabled={!due}>
              {due ? `Generate ${n(due)}` : "All generated"}
            </button>
          }
        />
        <Step
          index={4}
          done={p.issued > 0 && unsent === 0}
          title="Email"
          hint={p.mailReady ? "Sends each person a link to their certificate." : "Email isn't set up yet. Attendees can still find theirs on the site."}
          detail={!p.mailReady ? "Email isn't set up yet" : unsent ? `${plural(unsent, "person", "people")} not emailed yet` : p.emailed ? "Everyone has their link" : "Send each person their link"}
          action={
            <button type="button" className="o-btn o-btn-sm" onClick={() => setModal("email")} disabled={!p.issued}>
              {unsent && p.mailReady ? `Email ${n(unsent)}` : "Email certificates"}
            </button>
          }
        />
      </ol>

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
