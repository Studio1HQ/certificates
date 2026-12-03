import Link from "next/link";
import { getActivity, listEvents } from "@/lib/data";
import { formatDate, KIND_LABELS } from "@/lib/types";

export const metadata = { title: "Events" };

const STEPS = [
  { n: "01", title: "Create the event", text: "Add the name, date, venue, hosts and partners. They appear on every certificate." },
  { n: "02", title: "Import attendees", text: "Upload the Luma guest export, or any CSV or Excel list of names and emails." },
  { n: "03", title: "Generate & send", text: "Generate verifiable certificates in one click and email everyone their link." },
];

export default async function OrganiserHome() {
  const [events, activity] = await Promise.all([listEvents(), getActivity()]);
  const people = events.reduce((n, e) => n + e.participants, 0);
  const issued = events.reduce((n, e) => n + e.issued, 0);

  const stats = [
    { label: "Events", value: events.length },
    { label: "Attendees", value: people },
    { label: "Certificates", value: issued },
    { label: "Emailed", value: activity.emailed },
    { label: "Views", value: activity.views },
    { label: "Downloads", value: activity.downloads },
    { label: "Shares", value: activity.shares },
  ];

  return (
    <>
      <div className="o-head">
        <div>
          <h1>Events</h1>
          <p>Every Studio1 event and its certificates, in one place.</p>
        </div>
        <Link href="/organiser/events/new" className="o-btn o-btn-primary o-btn-icon">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 4.5v11M4.5 10h11" />
          </svg>
          New event
        </Link>
      </div>

      <section className="o-stats">
        {stats.map((s) => (
          <div key={s.label} className="o-stat">
            <span>{s.label}</span>
            <strong>{s.value.toLocaleString("en-IN")}</strong>
          </div>
        ))}
      </section>

      {events.length === 0 ? (
        <section className="o-steps">
          {STEPS.map((s) => (
            <article key={s.n} className="o-step">
              <span className="o-step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </section>
      ) : (
        <section className="o-folders" aria-label="Events">
          {events.map((e) => (
            <Link key={e.id} href={`/organiser/events/${e.id}`} className="o-folder-card">
              <div className="o-folder-card-top">
                <svg className="o-folder-art" viewBox="0 0 48 40" aria-hidden="true">
                  <path d="M2 6a4 4 0 0 1 4-4h11.2a4 4 0 0 1 2.9 1.2L23 6h19a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" className="o-folder-back" />
                  <path d="M2 13a3 3 0 0 1 3-3h38a3 3 0 0 1 3 3v21a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" className="o-folder-front" />
                </svg>
                <span className={`o-pill ${e.published ? "o-pill-green" : "o-pill-grey"}`}>{e.published ? "Live" : "Draft"}</span>
              </div>
              <strong>{e.name}</strong>
              <small>
                {KIND_LABELS[e.kind]} · {formatDate(e.startsOn)}
                {e.venue ? ` · ${e.venue}` : ""}
              </small>
              <div className="o-folder-meta">
                <span>
                  <b>{e.participants.toLocaleString("en-IN")}</b> attendees
                </span>
                <span>
                  <b>{e.issued.toLocaleString("en-IN")}</b> certificates
                </span>
                {e.eligible > e.issued ? <span className="o-pending">{e.eligible - e.issued} due</span> : null}
              </div>
            </Link>
          ))}
          <Link href="/organiser/events/new" className="o-folder-card o-folder-new">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <strong>New event</strong>
            <small>Create a folder for your next event</small>
          </Link>
        </section>
      )}
    </>
  );
}
