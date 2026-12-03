import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addParticipant,
  emailPending,
  emailTest,
  importParticipants,
  issueAll,
  setCheckedIn,
  setPublished,
  setRole,
} from "@/app/organiser/actions";
import { ActionButton, ActionForm, CheckToggle, FileDrop, RoleSelect, Submit } from "@/components/organiser/forms";
import { getActivity, getEventSummary, listParticipants } from "@/lib/data";
import { emailConfigured } from "@/lib/email";
import { formatDate, KIND_LABELS, ROLE_LABELS, ROLES, type Role } from "@/lib/types";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; page?: string }> };

const PER_PAGE = 100;

export async function generateMetadata({ params }: Props) {
  const event = await getEventSummary(Number((await params).id));
  return { title: event?.name ?? "Event" };
}

export default async function EventPage({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const q = sp.q ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  if (!Number.isInteger(id)) notFound();
  const [event, list, activity] = await Promise.all([
    getEventSummary(id),
    listParticipants(id, q, PER_PAGE, (page - 1) * PER_PAGE),
    getActivity({ eventId: id }),
  ]);
  if (!event) notFound();
  const pages = Math.max(1, Math.ceil(list.total / PER_PAGE));
  const pageHref = (n: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), ...(n > 1 ? { page: String(n) } : {}) })}`;

  const due = event.eligible - event.issued;
  const unsent = event.issued - activity.emailed;
  const mail = emailConfigured();

  const stats = [
    { label: "Attendees", value: event.participants },
    { label: "Checked in", value: event.checkedIn },
    { label: "Eligible", value: event.eligible },
    { label: "Certificates", value: event.issued },
    { label: "Emailed", value: activity.emailed },
    { label: "Opened", value: activity.opens },
    { label: "Views", value: activity.views },
    { label: "Downloads", value: activity.downloads },
    { label: "Shares", value: activity.shares },
  ];

  return (
    <>
      <Link href="/organiser" className="o-back">
        ← Events
      </Link>
      <div className="o-head">
        <div>
          <div className="o-title-row">
            <h1>{event.name}</h1>
            <span className={`o-pill ${event.published ? "o-pill-green" : "o-pill-grey"}`}>{event.published ? "Live" : "Draft"}</span>
          </div>
          <p>
            {KIND_LABELS[event.kind]} · {formatDate(event.startsOn)}
            {event.venue ? ` · ${event.venue}` : ""} · {event.eligibility === "checked_in" ? "Checked-in guests" : "Everyone approved"} get a
            certificate
          </p>
        </div>
        <div className="o-head-actions">
          <Link href={`/organiser/events/${event.id}/edit`} className="o-btn">
            Edit &amp; preview
          </Link>
          <ActionButton
            action={setPublished.bind(null, event.id, !event.published)}
            className={event.published ? "o-btn" : "o-btn o-btn-dark"}
            pending={event.published ? "Taking offline…" : "Going live…"}
            confirm={event.published ? "Take this event offline? Attendees won't be able to find their certificates." : undefined}
          >
            {event.published ? "Take offline" : "Go live"}
          </ActionButton>
        </div>
      </div>

      <section className="o-stats o-stats-9">
        {stats.map((s) => (
          <div key={s.label} className="o-stat">
            <span>{s.label}</span>
            <strong>{s.value.toLocaleString("en-IN")}</strong>
          </div>
        ))}
      </section>

      <section className="o-flow">
        <article className="o-card">
          <header className="o-card-head">
            <span className="o-step-n">01</span>
            <h2>Import attendees</h2>
            <p>Upload the Luma guest export, or any CSV or Excel file with name and email columns.</p>
          </header>
          <ActionForm action={importParticipants.bind(null, event.id)} className="o-form" resetOnSuccess>
            <FileDrop name="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
            <Submit pending="Importing…">Import</Submit>
          </ActionForm>
          <details className="o-more">
            <summary>Add one person</summary>
            <ActionForm action={addParticipant.bind(null, event.id)} className="o-form o-form-inline" resetOnSuccess>
              <input className="o-input" name="name" placeholder="Full name" required />
              <input className="o-input" name="email" type="email" placeholder="Email" required />
              <select className="o-select" name="role" defaultValue="participant">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <input className="o-input" name="award" placeholder="Award, e.g. 1st Place (optional)" />
              <Submit pending="Adding…">Add</Submit>
            </ActionForm>
          </details>
        </article>

        <article className="o-card">
          <header className="o-card-head">
            <span className="o-step-n">02</span>
            <h2>Generate certificates</h2>
            <p>
              {due > 0
                ? `${due} eligible ${due === 1 ? "person doesn't" : "people don't"} have a certificate yet.`
                : event.issued
                  ? "Everyone eligible has a certificate."
                  : "Import attendees, then generate their certificates."}
            </p>
          </header>
          <ActionButton action={issueAll.bind(null, event.id)} className="o-btn o-btn-primary" pending="Generating…" disabled={due <= 0}>
            {due > 0 ? `Generate ${due} ${due === 1 ? "certificate" : "certificates"}` : "Generate certificates"}
          </ActionButton>
          <p className="o-note">Each gets a unique ID, a verification page and a QR code. Attendees can also claim theirs on the site once the event is live.</p>
        </article>

        <article className="o-card">
          <header className="o-card-head">
            <span className="o-step-n">03</span>
            <h2>Email attendees</h2>
            <p>
              {!mail
                ? "Add RESEND_API_KEY and EMAIL_FROM to send emails."
                : unsent > 0
                  ? `${unsent} ${unsent === 1 ? "person hasn't" : "people haven't"} been emailed yet.`
                  : event.issued
                    ? "Everyone with a certificate has been emailed."
                    : "Generate certificates first."}
            </p>
          </header>
          <ActionButton
            action={emailPending.bind(null, event.id)}
            className="o-btn o-btn-primary"
            pending="Sending…"
            disabled={!mail || unsent <= 0}
            confirm={`Email ${unsent} ${unsent === 1 ? "person" : "people"} their certificate link?`}
          >
            {unsent > 0 ? `Email ${unsent} ${unsent === 1 ? "person" : "people"}` : "Email certificates"}
          </ActionButton>
          <details className="o-more">
            <summary>Send a test to yourself</summary>
            <ActionForm action={emailTest.bind(null, event.id)} className="o-form o-form-inline">
              <input className="o-input" name="to" type="email" placeholder="you@studio1.com" required />
              <Submit pending="Sending…" className="o-btn">
                Send test
              </Submit>
            </ActionForm>
          </details>
        </article>
      </section>

      <section className="o-card o-card-flush">
        <header className="o-table-head">
          <h2>
            Attendees <span>{list.total.toLocaleString("en-IN")}</span>
          </h2>
          <div className="o-table-tools">
            <form className="o-search" role="search">
              <input className="o-input" type="search" name="q" defaultValue={q} placeholder="Search name or email" />
            </form>
            <a className="o-btn" href={`/organiser/events/${event.id}/export`}>
              Export CSV
            </a>
          </div>
        </header>

        {list.rows.length === 0 ? (
          <p className="o-empty">{q ? "No one matches that search." : "No attendees yet. Import your Luma guest list to get started."}</p>
        ) : (
          <div className="o-table-wrap">
            <table className="o-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Checked in</th>
                  <th>Certificate</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/organiser/participants/${p.id}`} className="o-row-link">
                        <strong>{p.name}</strong>
                        <small>{p.email}</small>
                      </Link>
                    </td>
                    <td>
                      <RoleSelect value={p.role} onChange={setRole.bind(null, p.id) as (role: Role) => Promise<void>} />
                    </td>
                    <td>
                      <CheckToggle value={p.checkedIn} label={`${p.name} checked in`} onChange={setCheckedIn.bind(null, p.id)} />
                    </td>
                    <td>
                      {p.certificateId ? (
                        <a href={`/certificate/${p.certificateId}`} target="_blank" className={`o-cert${p.revoked ? " is-revoked" : ""}`}>
                          {p.certificateId}
                        </a>
                      ) : p.eligible ? (
                        <span className="o-pill o-pill-amber">Due</span>
                      ) : (
                        <span className="o-muted">Not eligible</span>
                      )}
                    </td>
                    <td>
                      {p.emailStatus === "sent" ? (
                        <span className={`o-pill ${p.opened ? "o-pill-green" : "o-pill-blue"}`}>{p.opened ? "Opened" : "Sent"}</span>
                      ) : p.emailStatus === "failed" ? (
                        <span className="o-pill o-pill-red" title={p.emailError ?? ""}>
                          Failed
                        </span>
                      ) : (
                        <span className="o-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 ? (
          <nav className="o-pager" aria-label="Attendee pages">
            <span>
              {((page - 1) * PER_PAGE + 1).toLocaleString("en-IN")}–{Math.min(page * PER_PAGE, list.total).toLocaleString("en-IN")} of{" "}
              {list.total.toLocaleString("en-IN")}
            </span>
            <div>
              {page > 1 ? (
                <Link className="o-btn" href={pageHref(page - 1)}>
                  Previous
                </Link>
              ) : null}
              {page < pages ? (
                <Link className="o-btn" href={pageHref(page + 1)}>
                  Next
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
