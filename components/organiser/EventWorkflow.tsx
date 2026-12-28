"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { FormState } from "@/app/organiser/actions";
import { ActionButton, ActionForm, FileDrop, Submit } from "@/components/organiser/forms";
import { ROLES, ROLE_LABELS } from "@/lib/types";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

type Props = {
  live: boolean;
  registered: number; // people
  attended: number; // people
  issued: number; // certificates
  due: number; // certificates that can be generated now
  emailed: number;
  unsent: number;
  mailReady: boolean;
  importAction: FormAction;
  addAction: FormAction;
  generateAction: () => Promise<FormState>;
  emailAction: () => Promise<FormState>;
  testAction: FormAction;
};

const n = (v: number) => v.toLocaleString("en-IN");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;

// Phosphor icons (https://phosphoricons.com, MIT licence), unchanged.
const ICONS = {
  people: "M256,136a8,8,0,0,1-8,8H232v16a8,8,0,0,1-16,0V144H200a8,8,0,0,1,0-16h16V112a8,8,0,0,1,16,0v16h16A8,8,0,0,1,256,136Zm-57.87,58.85a8,8,0,0,1-12.26,10.3C165.75,181.19,138.09,168,108,168s-57.75,13.19-77.87,37.15a8,8,0,0,1-12.25-10.3c14.94-17.78,33.52-30.41,54.17-37.17a68,68,0,1,1,71.9,0C164.6,164.44,183.18,177.07,198.13,194.85ZM108,152a52,52,0,1,0-52-52A52.06,52.06,0,0,0,108,152Z",
  checkins: "M232,104a8,8,0,0,0,8-8V64a16,16,0,0,0-16-16H32A16,16,0,0,0,16,64V96a8,8,0,0,0,8,8,24,24,0,0,1,0,48,8,8,0,0,0-8,8v32a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V160a8,8,0,0,0-8-8,24,24,0,0,1,0-48ZM32,167.2a40,40,0,0,0,0-78.4V64H88V192H32Zm192,0V192H104V64H224V88.8a40,40,0,0,0,0,78.4Z",
  certificate: "M128,136a8,8,0,0,1-8,8H72a8,8,0,0,1,0-16h48A8,8,0,0,1,128,136Zm-8-40H72a8,8,0,0,0,0,16h48a8,8,0,0,0,0-16Zm112,65.47V224A8,8,0,0,1,220,231l-24-13.74L172,231A8,8,0,0,1,160,224V200H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216a16,16,0,0,1,16,16V86.53a51.88,51.88,0,0,1,0,74.94ZM160,184V161.47A52,52,0,0,1,216,76V56H40V184Zm56-12a51.88,51.88,0,0,1-40,0v38.22l16-9.16a8,8,0,0,1,7.94,0l16,9.16Zm16-48a36,36,0,1,0-36,36A36,36,0,0,0,232,124Z",
  email: "M227.32,28.68a16,16,0,0,0-15.66-4.08l-.15,0L19.57,82.84a16,16,0,0,0-2.49,29.8L102,154l41.3,84.87A15.86,15.86,0,0,0,157.74,248q.69,0,1.38-.06a15.88,15.88,0,0,0,14-11.51l58.2-191.94c0-.05,0-.1,0-.15A16,16,0,0,0,227.32,28.68ZM157.83,231.85l-.05.14,0-.07-40.06-82.3,48-48a8,8,0,0,0-11.31-11.31l-48,48L24.08,98.25l-.07,0,.14,0L216,40Z",
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="o-solid" viewBox="0 0 256 256" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Its contents only exist while it's open, so every visit starts clean: no old messages, no leftover typing.
function Modal({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    // The browser also reports a close we asked for ourselves. Ignoring that lets one window lead to another.
    <dialog ref={ref} className="o-modal" onClose={() => open && onClose()} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="o-modal-panel">
        <header className="o-modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="o-iconbtn" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        {open ? children : null}
      </div>
    </dialog>
  );
}

function Foot({ onClose, close = "Close", children }: { onClose: () => void; close?: string; children?: React.ReactNode }) {
  return (
    <div className="o-modal-foot">
      <button type="button" className="o-btn" onClick={onClose}>
        {close}
      </button>
      {children}
    </div>
  );
}

// A tile: what it counts and its action on top, then the number.
function Stat({ label, value, note, children }: { label: string; value: number; note: string; children: React.ReactNode }) {
  return (
    <div className="o-sum-item">
      <div className="o-sum-top">
        <h2>{label}</h2>
        {children}
      </div>
      <div className="o-sum-value">
        <strong>{n(value)}</strong>
        <p>{note}</p>
      </div>
    </div>
  );
}

type Window = "import" | "checkins" | "generate" | "email";

// The event at a glance: four numbers, each with the one action that moves it forward.
export function EventWorkflow(p: Props) {
  const [open, setOpen] = useState<Window | null>(null);
  const [tab, setTab] = useState<"file" | "one">("file");
  const [done, setDone] = useState(""); // what just happened, shown in place of the window's question
  const show = (w: Window) => {
    setDone("");
    setTab("file");
    setOpen(w);
  };
  const close = () => setOpen(null);
  const rate = p.registered ? Math.round((p.attended / p.registered) * 100) : 0;
  const nobody = p.registered === 0;

  const fileForm = (label: string, hint: React.ReactNode) => (
    <ActionForm
      action={p.importAction}
      resetOnSuccess
      footer={
        <Foot onClose={close}>
          <Submit pending="Importing…">{label}</Submit>
        </Foot>
      }
    >
      <FileDrop name="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
      <p className="o-hint">{hint}</p>
    </ActionForm>
  );

  return (
    <>
      <section className="o-sum" aria-label="Event progress">
        <Stat label="Registered" value={p.registered} note={nobody ? "No one yet" : "On the guest list"}>
          <button type="button" className="o-btn" onClick={() => show("import")}>
            <Icon name="people" />
            Import people
          </button>
        </Stat>

        <Stat label="Attended" value={p.attended} note={nobody ? "Counted from check-ins" : `${rate}% of registered`}>
          <button type="button" className="o-btn" onClick={() => show("checkins")}>
            <Icon name="checkins" />
            Import check-ins
          </button>
        </Stat>

        <Stat label="Certificates" value={p.issued} note={p.due ? `${n(p.due)} ready to generate` : p.issued ? "All generated" : "None yet"}>
          {p.issued && !p.due ? (
            <Link href="?filter=issued" scroll={false} className="o-btn">
              <Icon name="certificate" />
              View all
            </Link>
          ) : (
            <button type="button" className={`o-btn${p.due ? " o-btn-primary" : ""}`} onClick={() => show("generate")}>
              <Icon name="certificate" />
              {p.due ? `Generate ${n(p.due)}` : "Generate"}
            </button>
          )}
        </Stat>

        <Stat
          label="Emailed"
          value={p.emailed}
          note={!p.mailReady ? "Email isn't set up yet" : p.unsent ? `${n(p.unsent)} not sent yet` : p.emailed ? "Everyone has their link" : "Nothing to send yet"}
        >
          <button type="button" className="o-btn" onClick={() => show("email")}>
            <Icon name="email" />
            {p.mailReady && p.unsent ? `Email ${n(p.unsent)}` : "Send emails"}
          </button>
        </Stat>
      </section>

      <Modal open={open === "import"} onClose={close} title="Import attendees" subtitle="Importing the same people again updates them. Nobody is added twice.">
        <div className="o-seg o-seg-wide" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "file"} className={tab === "file" ? "is-on" : undefined} onClick={() => setTab("file")}>
            Upload a file
          </button>
          <button type="button" role="tab" aria-selected={tab === "one"} className={tab === "one" ? "is-on" : undefined} onClick={() => setTab("one")}>
            Add one person
          </button>
        </div>
        {tab === "file" ? (
          fileForm(
            "Import attendees",
            <>
              A Luma guest list (Manage → Guests → Download CSV), or any CSV or Excel file with name and email columns. Add role and award
              columns for winners.
            </>,
          )
        ) : (
          <ActionForm
            action={p.addAction}
            resetOnSuccess
            footer={
              <Foot onClose={close}>
                <Submit pending="Adding…">Add person</Submit>
              </Foot>
            }
          >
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
          </ActionForm>
        )}
      </Modal>

      <Modal open={open === "checkins"} onClose={close} title="Import check-ins" subtitle="Marks everyone who checked in as attended, so they qualify for a certificate.">
        {fileForm("Import check-ins", <>After the event, download the guest list from Luma again (Manage → Guests → Download CSV) and upload it here.</>)}
      </Modal>

      <Modal
        open={open === "generate"}
        onClose={close}
        title={done ? "Certificates generated" : "Generate certificates"}
        subtitle={done || (p.due ? `${plural(p.due, "certificate is", "certificates are")} ready to generate.` : "Nothing to generate yet.")}
      >
        {done ? (
          <>
            <p className="o-modal-text">
              {p.live ? "People can find theirs on the certificate site now, with their email." : "The event is still a draft. Click Go live when you want people to be able to find theirs."}
            </p>
            <Foot onClose={close} close="Done" />
          </>
        ) : p.due ? (
          <>
            <ul className="o-modal-list">
              <li>Each certificate gets its own ID, QR code and verification page.</li>
              {p.due + p.issued > p.registered ? <li>Some people get more than one: a winner also gets a participation certificate.</li> : null}
              <li>{p.live ? "People can find theirs right away on the certificate site." : "People can find theirs once the event is live."}</li>
              <li>Nothing is emailed. You choose when to send the links.</li>
            </ul>
            <Foot onClose={close} close="Cancel">
              <ActionButton action={p.generateAction} className="o-btn o-btn-primary" pending="Generating…" onDone={setDone}>
                Generate {plural(p.due, "certificate", "certificates")}
              </ActionButton>
            </Foot>
          </>
        ) : (
          <>
            <p className="o-modal-text">
              {nobody
                ? "Import your attendees first. Everyone who checked in, plus winners, mentors, speakers and other roles, gets a certificate."
                : "No one qualifies yet. Import the check-ins, or mark people as attended in the list."}
            </p>
            <Foot onClose={close}>
              <button type="button" className="o-btn o-btn-primary" onClick={() => show(nobody ? "import" : "checkins")}>
                {nobody ? "Import attendees" : "Import check-ins"}
              </button>
            </Foot>
          </>
        )}
      </Modal>

      <Modal
        open={open === "email"}
        onClose={close}
        title={done ? "Emails sent" : "Email certificates"}
        subtitle={
          done ||
          (!p.mailReady
            ? "Email sending isn't set up yet."
            : p.unsent
              ? `${plural(p.unsent, "email", "emails")} to send, one for each certificate, with its link.`
              : p.issued
                ? "Everyone has already been emailed."
                : "There are no certificates to send yet.")
        }
      >
        {!p.mailReady ? (
          <>
            <p className="o-modal-text">
              Add <code>RESEND_API_KEY</code> and <code>EMAIL_FROM</code> to the site&apos;s settings to turn it on. Until then, people can find their
              certificate on the site with their email.
            </p>
            <Foot onClose={close} />
          </>
        ) : done || !p.issued ? (
          <>
            {done ? null : <p className="o-modal-text">Generate the certificates first, then send the links from here.</p>}
            <Foot onClose={close} close={done ? "Done" : "Close"} />
          </>
        ) : (
          <>
            <p className="o-modal-text">
              {p.live
                ? "Certificates that were already emailed are left out, so nobody gets the same one twice."
                : "The event is still a draft, so the links wouldn't open yet. Click Go live first, then send the emails."}
            </p>
            <ActionForm action={p.testAction} className="o-form o-form-inline">
              <input className="o-input" name="to" type="email" placeholder="Send yourself a test first" aria-label="Email for the test" required />
              <Submit pending="Sending…" className="o-btn">
                Send test
              </Submit>
            </ActionForm>
            <Foot onClose={close} close="Cancel">
              <ActionButton action={p.emailAction} className="o-btn o-btn-primary" pending="Sending…" disabled={!p.unsent || !p.live} onDone={setDone}>
                Send {plural(p.unsent, "email", "emails")}
              </ActionButton>
            </Foot>
          </>
        )}
      </Modal>
    </>
  );
}
