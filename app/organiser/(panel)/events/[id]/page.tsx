import Link from "next/link";
import { Crumbs, eventCrumbs } from "@/components/organiser/Crumbs";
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
import { EventTabs } from "@/components/organiser/EventTabs";
import { EventWorkflow } from "@/components/organiser/EventWorkflow";
import { ActionButton, CheckToggle, RoleSelect } from "@/components/organiser/forms";
import { getActivity, getEventSummary, listParticipants } from "@/lib/data";
import { emailConfigured } from "@/lib/email";
import { eventTitle, formatDate, KIND_LABELS, type Role } from "@/lib/types";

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


  return (
    <>
      <Crumbs items={eventCrumbs(event)} />
      <div className="o-head">
        <div>
          <div className="o-title-row">
            <h1>{eventTitle(event)}</h1>
            <span className={`o-pill ${event.published ? "o-pill-green" : "o-pill-grey"}`}>{event.published ? "Live" : "Draft"}</span>
          </div>
          <p>
            {KIND_LABELS[event.kind]} · {formatDate(event.startsOn)}
            {event.venue ? ` · ${event.venue}` : ""}
          </p>
        </div>
        <div className="o-head-actions">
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

      <EventTabs eventId={event.id} />

      <EventWorkflow
        live={event.published}
        registered={event.participants}
        footfall={event.checkedIn}
        eligible={event.eligible}
        issued={event.issued}
        emailed={activity.emailed}
        mailReady={emailConfigured()}
        importAction={importParticipants.bind(null, event.id)}
        addAction={addParticipant.bind(null, event.id)}
        generateAction={issueAll.bind(null, event.id)}
        emailAction={emailPending.bind(null, event.id)}
        testAction={emailTest.bind(null, event.id)}
      />

      <section className="o-card o-card-flush">
        <header className="o-table-head">
          <h2>
            Attendees <span>{list.total.toLocaleString("en-IN")}</span>
          </h2>
          <div className="o-table-tools">
            <form className="o-search" role="search">
              <input className="o-input" type="search" name="q" defaultValue={q} placeholder="Search name or email" />
            </form>
          </div>
        </header>

        {list.rows.length === 0 ? (
          <p className="o-empty">{q ? "No one matches that search." : "No attendees yet. Use Import above to add your Luma guest list."}</p>
        ) : (
          <div className="o-table-wrap">
            <table className="o-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Attended</th>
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
