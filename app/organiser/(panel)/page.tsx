import Link from "next/link";
import { listEvents, type EventSummary } from "@/lib/data";
import { KIND_LABELS, eventTitle } from "@/lib/types";

export const metadata = { title: "Overview" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Today's date in India, as YYYY-MM-DD.
function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function when(startsOn: string, today: string) {
  if (!startsOn) return "Date to be confirmed";
  const d = daysBetween(today, startsOn);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d > 1) return `in ${d} days`;
  if (d === -1) return "Yesterday";
  return `${-d} days ago`;
}

function status(e: EventSummary, today: string): { label: string; tone: string } {
  const past = Boolean(e.startsOn) && e.startsOn < today;
  if (e.published) return past ? { label: "Completed", tone: "o-pill-grey" } : { label: "Live", tone: "o-pill-green" };
  return past ? { label: "Draft", tone: "o-pill-grey" } : { label: "Planning", tone: "o-pill-amber" };
}

function EventRow({ e, today }: { e: EventSummary; today: string }) {
  const [, m, d] = e.startsOn ? e.startsOn.split("-") : ["", "", ""];
  const s = status(e, today);
  const due = Math.max(0, e.eligible - e.issued);
  return (
    <li>
      <Link href={`/organiser/events/${e.id}`} className="o-erow">
        <span className="o-erow-date" aria-hidden="true">
          {e.startsOn ? (
            <>
              <small>{MONTHS[Number(m) - 1]}</small>
              <strong>{Number(d)}</strong>
            </>
          ) : (
            <small>TBC</small>
          )}
        </span>
        <span className="o-erow-main">
          <strong>{eventTitle(e)}</strong>
          <small>
            {KIND_LABELS[e.kind]}
            {e.venue ? ` · ${e.venue}` : ""} · {when(e.startsOn, today)}
          </small>
        </span>
        <span className="o-erow-meta">
          {e.participants
            ? `${e.participants.toLocaleString("en-IN")} ${e.participants === 1 ? "attendee" : "attendees"} · ${e.issued.toLocaleString("en-IN")} issued`
            : "No attendees yet"}
          {due ? <em>{due} due</em> : null}
        </span>
        <span className={`o-pill ${s.tone}`}>{s.label}</span>
        <svg className="o-erow-go" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M8 5l5 5-5 5" />
        </svg>
      </Link>
    </li>
  );
}

export default async function OrganiserHome() {
  const events = await listEvents();
  const today = todayIST();
  const upcoming = events
    .filter((e) => !e.startsOn || e.startsOn >= today)
    .sort((a, b) => (a.startsOn || "9999").localeCompare(b.startsOn || "9999"));
  const past = events.filter((e) => e.startsOn && e.startsOn < today).sort((a, b) => b.startsOn.localeCompare(a.startsOn));

  const stats = [
    { label: "Events", value: events.length },
    { label: "Attendees", value: events.reduce((n, e) => n + e.participants, 0) },
    { label: "Certificates issued", value: events.reduce((n, e) => n + e.issued, 0) },
  ];

  return (
    <>
      <div className="o-head">
        <div>
          <h1>Overview</h1>
          <p>All Studio1 events and their certificates.</p>
        </div>
        <Link href="/organiser/events/new" className="o-btn o-btn-primary o-btn-icon">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 4.5v11M4.5 10h11" />
          </svg>
          New event
        </Link>
      </div>

      <section className="o-stats o-stats-3">
        {stats.map((s) => (
          <div key={s.label} className="o-stat">
            <span>{s.label}</span>
            <strong>{s.value.toLocaleString("en-IN")}</strong>
          </div>
        ))}
      </section>

      <section className="o-elist">
        <h2 className="o-elist-title">
          Upcoming <span>{upcoming.length}</span>
        </h2>
        {upcoming.length ? (
          <ul>
            {upcoming.map((e) => (
              <EventRow key={e.id} e={e} today={today} />
            ))}
          </ul>
        ) : (
          <p className="o-elist-empty">Nothing scheduled. Create an event to get started.</p>
        )}
      </section>

      {past.length ? (
        <section className="o-elist">
          <h2 className="o-elist-title">
            Past <span>{past.length}</span>
          </h2>
          <ul>
            {past.map((e) => (
              <EventRow key={e.id} e={e} today={today} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
