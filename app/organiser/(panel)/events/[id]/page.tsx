import Link from "next/link";
import { notFound } from "next/navigation";
import { addParticipant, emailPending, emailTest, importParticipants, issueAll, removeNotEligible } from "@/app/organiser/actions";
import { AttendeeTable } from "@/components/organiser/AttendeeTable";
import { EventHeader } from "@/components/organiser/EventHeader";
import { EventWorkflow } from "@/components/organiser/EventWorkflow";
import { ActionButton } from "@/components/organiser/forms";
import { getEventSummary, listParticipants, type AttendeeFilter } from "@/lib/data";
import { emailConfigured } from "@/lib/email";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; page?: string; filter?: string }> };

const PER_PAGE = 100;
const FILTERS: { key: AttendeeFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "attended", label: "Attended" },
  { key: "absent", label: "Not attended" },
  { key: "due", label: "Ready" },
  { key: "issued", label: "Issued" },
];
const num = (v: number) => v.toLocaleString("en-IN");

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
  const [event, list] = await Promise.all([getEventSummary(id), listParticipants(id, q, PER_PAGE, (page - 1) * PER_PAGE, filter)]);
  if (!event) notFound();
  const pages = Math.max(1, Math.ceil(list.total / PER_PAGE));
  const href = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const next = { q, filter: filter === "all" ? undefined : filter, page: undefined as number | undefined, ...over };
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== "" && !(k === "page" && Number(v) <= 1)) p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : "?";
  };
  const { notEligible } = event;
  // People who didn't qualify only show in these two views, so that's where they can be cleared out.
  const canClear = notEligible > 0 && (filter === "all" || filter === "absent");

  return (
    <>
      <EventHeader event={event} />

      <EventWorkflow
        live={event.published}
        registered={event.participants}
        attended={event.checkedIn}
        issued={event.issued}
        due={event.due}
        emailed={event.emailed}
        unsent={event.unsent}
        mailReady={emailConfigured()}
        importAction={importParticipants.bind(null, event.id)}
        addAction={addParticipant.bind(null, event.id)}
        generateAction={issueAll.bind(null, event.id)}
        emailAction={emailPending.bind(null, event.id)}
        testAction={emailTest.bind(null, event.id)}
      />

      <section aria-labelledby="attendees">
        <h2 id="attendees" className="o-sr">
          Attendees
        </h2>
        {event.participants === 0 ? (
          <div className="o-empty">
            <h3>No attendees yet</h3>
            <p>Import your guest list and everyone will show up here.</p>
          </div>
        ) : (
          <AttendeeTable
            rows={list.rows}
            filters={FILTERS}
            // React checks parts handed over like this as list items, so each one has a key.
            tools={
              <>
                {canClear ? (
                  <ActionButton
                    key="clear"
                    action={removeNotEligible.bind(null, event.id)}
                    pending="Removing…"
                    confirmTitle="Remove everyone who isn't eligible?"
                    confirm={`${num(notEligible)} ${notEligible === 1 ? "person" : "people"} who didn't attend and ${notEligible === 1 ? "has" : "have"} no certificate will be deleted from this event. This can't be undone.`}
                    confirmLabel={`Remove ${num(notEligible)}`}
                    danger
                  >
                    Remove not eligible ({num(notEligible)})
                  </ActionButton>
                ) : null}
                <a key="export" className="o-btn" href={`/organiser/events/${event.id}/export`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 15V3M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  </svg>
                  Export CSV
                </a>
              </>
            }
            empty={
              <div key="empty" className="o-empty">
                <h3>No one matches</h3>
                <p>Try another filter or search.</p>
              </div>
            }
            pager={
              pages > 1 ? (
                <nav key="pager" className="o-pager" aria-label="Attendee pages">
                  <span>
                    {num((page - 1) * PER_PAGE + 1)}–{num(Math.min(page * PER_PAGE, list.total))} of {num(list.total)}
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
              ) : null
            }
          />
        )}
      </section>
    </>
  );
}
