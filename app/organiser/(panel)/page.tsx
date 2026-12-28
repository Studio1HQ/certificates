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

function EventRow({ e, today }: { e: EventSummary; today: string }) {
  const [, m, d] = e.startsOn ? e.startsOn.split("-") : ["", "", ""];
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
          {e.due ? <em>{e.due.toLocaleString("en-IN")} ready to generate</em> : null}
        </span>
        <span className={`o-pill${e.published ? " is-live" : ""}`}>{e.published ? "Live" : "Draft"}</span>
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
    { label: "Certificates", value: events.reduce((n, e) => n + e.issued, 0) },
  ];

  return (
    <>
      <div className="o-head">
        <div>
          <h1>Overview</h1>
          <p>All Studio1 events and their certificates.</p>
        </div>
        <Link href="/organiser/events/new" className="o-btn o-btn-primary">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M12 5v14" />
          </svg>
          New event
        </Link>
      </div>

      <section className="o-sum o-sum-3">
        {stats.map((s) => (
          <div key={s.label} className="o-sum-item">
            <div>
              <h2>{s.label}</h2>
              <strong>{s.value.toLocaleString("en-IN")}</strong>
            </div>
          </div>
        ))}
      </section>

      <section className="o-elist">
        <h2>
          Upcoming <span>{upcoming.length}</span>
        </h2>
        {upcoming.length ? (
          <ul>
            {upcoming.map((e) => (
              <EventRow key={e.id} e={e} today={today} />
            ))}
          </ul>
        ) : (
          <div className="o-empty">
            <h3>Nothing scheduled</h3>
            <p>Create an event to get started.</p>
          </div>
        )}
      </section>

      {past.length ? (
        <section className="o-elist">
          <h2>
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
