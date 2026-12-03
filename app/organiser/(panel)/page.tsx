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
        <Link href="/organiser/events/new" className="o-btn o-btn-primary">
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
        <section className="o-card o-card-flush">
          <table className="o-table">
            <thead>
              <tr>
                <th>Event</th>
                <th className="num">Attendees</th>
                <th className="num">Eligible</th>
                <th className="num">Certificates</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`/organiser/events/${e.id}`} className="o-row-link">
                      <strong>{e.name}</strong>
                      <small>
                        {KIND_LABELS[e.kind]} · {formatDate(e.startsOn)}
                        {e.venue ? ` · ${e.venue}` : ""}
                      </small>
                    </Link>
                  </td>
                  <td className="num">{e.participants}</td>
                  <td className="num">{e.eligible}</td>
                  <td className="num">
                    {e.issued}
                    {e.eligible > e.issued ? <span className="o-pending"> +{e.eligible - e.issued} due</span> : null}
                  </td>
                  <td>
                    <span className={`o-pill ${e.published ? "o-pill-green" : "o-pill-grey"}`}>{e.published ? "Live" : "Draft"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
