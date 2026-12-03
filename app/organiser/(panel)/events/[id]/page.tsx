import Link from "next/link";
import { notFound } from "next/navigation";
import { addParticipant, emailPending, emailTest, importParticipants, issueAll, removeNotEligible } from "@/app/organiser/actions";
import { AttendeeTable } from "@/components/organiser/AttendeeTable";
import { EventHeader } from "@/components/organiser/EventHeader";
import { EventWorkflow, OpenImportButton } from "@/components/organiser/EventWorkflow";
import { ActionButton } from "@/components/organiser/forms";
import { attendeeFaces, getActivity, getEventSummary, listParticipants, type AttendeeFilter } from "@/lib/data";
import { emailConfigured } from "@/lib/email";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; page?: string; filter?: string }> };

const PER_PAGE = 100;
const FILTERS: { key: AttendeeFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "attended", label: "Attended" },
  { key: "absent", label: "Not attended" },
  { key: "due", label: "Certificate due" },
  { key: "issued", label: "Issued" },
];

export async function generateMetadata({ params }: Props) {
  const event = await getEventSummary(Number((await params).id));
  return { title: event?.name ?? "Event" };
}

export default async function EventPage({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const q = sp.q ?? "";
  const filter = (FILTERS.some((f) => f.key === sp.filter) ? sp.filter : "all") as AttendeeFilter;
  const page = Math.max(1, Number(sp.page) || 1);
  if (!Number.isInteger(id)) notFound();
  const [event, list, activity, faces] = await Promise.all([
    getEventSummary(id),
    listParticipants(id, q, PER_PAGE, (page - 1) * PER_PAGE, filter),
    getActivity({ eventId: id }),
    attendeeFaces(id, 8),
  ]);
  if (!event) notFound();
  const pages = Math.max(1, Math.ceil(list.total / PER_PAGE));
  const href = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const next = { q, filter: filter === "all" ? undefined : filter, page: undefined as number | undefined, ...over };
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== "" && !(k === "page" && Number(v) <= 1)) p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : "?";
  };
  const notEligible = Math.max(0, event.participants - event.eligible);

  return (
    <>
      <EventHeader event={event} />

      <EventWorkflow
        live={event.published}
        registered={event.participants}
        footfall={event.checkedIn}
        eligible={event.eligible}
        issued={event.issued}
        emailed={activity.emailed}
        faces={faces}
        mailReady={emailConfigured()}
        importAction={importParticipants.bind(null, event.id)}
        addAction={addParticipant.bind(null, event.id)}
        generateAction={issueAll.bind(null, event.id)}
        emailAction={emailPending.bind(null, event.id)}
        testAction={emailTest.bind(null, event.id)}
      />

      <section className="o-people">
        <div className="o-people-head">
          <h2>
            Attendees <span>{list.total.toLocaleString("en-IN")} · sorted by name</span>
          </h2>
          <div className="o-toolbar-end">
            {notEligible > 0 ? (
              <ActionButton
                action={removeNotEligible.bind(null, event.id)}
                className="o-btn o-btn-outline-danger"
                pending="Removing…"
                confirm={`Remove ${notEligible} people who didn't attend and have no certificate? This can't be undone.`}
              >
                Remove not eligible ({notEligible.toLocaleString("en-IN")})
              </ActionButton>
            ) : null}
            <OpenImportButton />
          </div>
        </div>

        <div className="o-toolbar">
          <nav className="o-chips" aria-label="Filter attendees">
            {FILTERS.map((f) => (
              <Link key={f.key} href={href({ filter: f.key === "all" ? undefined : f.key })} className={`o-chip-f${filter === f.key ? " is-on" : ""}`} aria-current={filter === f.key ? "true" : undefined}>
                {f.label}
              </Link>
            ))}
          </nav>
          <form className="o-search o-search-pill" role="search">
            {filter !== "all" ? <input type="hidden" name="filter" value={filter} /> : null}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input type="search" name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search attendees" />
          </form>
        </div>

        {list.rows.length === 0 ? (
          <p className="o-empty o-card">
            {q || filter !== "all" ? "No one matches. Try another filter or search." : "No attendees yet. Use Import attendees to add your Luma guest list."}
          </p>
        ) : (
          <div className="o-card o-card-flush">
            <AttendeeTable rows={list.rows} />
            {pages > 1 ? (
              <nav className="o-pager" aria-label="Attendee pages">
                <span>
                  {((page - 1) * PER_PAGE + 1).toLocaleString("en-IN")}–{Math.min(page * PER_PAGE, list.total).toLocaleString("en-IN")} of{" "}
                  {list.total.toLocaleString("en-IN")}
                </span>
                <div>
                  {page > 1 ? (
                    <Link className="o-btn" href={href({ page: page - 1 })}>
                      Previous
                    </Link>
                  ) : null}
                  {page < pages ? (
                    <Link className="o-btn" href={href({ page: page + 1 })}>
                      Next
                    </Link>
                  ) : null}
                </div>
              </nav>
            ) : null}
          </div>
        )}
      </section>
    </>
  );
}
