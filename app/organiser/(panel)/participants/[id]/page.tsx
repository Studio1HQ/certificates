import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteParticipant, emailOne, issueOne, setRevoked } from "@/app/organiser/actions";
import { ActionButton } from "@/components/organiser/forms";
import { ParticipantForm } from "@/components/organiser/ParticipantForm";
import { getActivity, getEvent, getParticipant } from "@/lib/data";
import { emailConfigured } from "@/lib/email";
import { credentialName } from "@/lib/types";

export const metadata = { title: "Attendee" };

export default async function ParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  const p = await getParticipant(Number((await params).id));
  if (!p) notFound();
  const [event, activity] = await Promise.all([
    getEvent(p.eventId),
    p.certificateId ? getActivity({ certificateId: p.certificateId }) : Promise.resolve(null),
  ]);
  if (!event) notFound();
  const mail = emailConfigured();

  return (
    <>
      <Link href={`/organiser/events/${event.id}`} className="o-back">
        ← {event.name}
      </Link>
      <div className="o-head">
        <div>
          <h1>{p.name}</h1>
          <p>{p.email}</p>
        </div>
      </div>

      <div className="o-split">
        <section className="o-card">
          <header className="o-card-head">
            <h2>Details</h2>
            <p>Changing the name also updates their certificate.</p>
          </header>
          <ParticipantForm p={p} />
        </section>

        <aside className="o-side">
          <section className="o-card">
            <header className="o-card-head">
              <h2>Certificate</h2>
              <p>{credentialName(p.role)}</p>
            </header>
            {p.certificateId ? (
              <>
                <dl className="o-dl">
                  <div>
                    <dt>ID</dt>
                    <dd>
                      <a href={`/certificate/${p.certificateId}`} target="_blank" className={`o-cert${p.revoked ? " is-revoked" : ""}`}>
                        {p.certificateId}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{p.revoked ? <span className="o-pill o-pill-red">Revoked</span> : <span className="o-pill o-pill-green">Valid</span>}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{p.emailStatus === "sent" ? (p.opened ? "Opened" : "Sent") : p.emailStatus === "failed" ? "Failed" : "Not sent"}</dd>
                  </div>
                  {activity ? (
                    <>
                      <div>
                        <dt>Views</dt>
                        <dd>{activity.views}</dd>
                      </div>
                      <div>
                        <dt>Downloads</dt>
                        <dd>{activity.downloads}</dd>
                      </div>
                      <div>
                        <dt>Shares</dt>
                        <dd>{activity.shares}</dd>
                      </div>
                    </>
                  ) : null}
                </dl>
                <div className="o-stack">
                  {!p.revoked ? (
                    <ActionButton
                      action={emailOne.bind(null, event.id, p.certificateId)}
                      className="o-btn"
                      pending="Sending…"
                      disabled={!mail}
                      confirm={`Email ${p.name} their certificate link?`}
                    >
                      {p.emailStatus === "sent" ? "Email again" : "Email certificate"}
                    </ActionButton>
                  ) : null}
                  <ActionButton
                    action={setRevoked.bind(null, p.certificateId, !p.revoked)}
                    className={p.revoked ? "o-btn" : "o-btn o-btn-danger"}
                    pending="Saving…"
                    confirm={p.revoked ? undefined : "Revoke this certificate? Its page will show it is no longer valid."}
                  >
                    {p.revoked ? "Restore certificate" : "Revoke certificate"}
                  </ActionButton>
                </div>
              </>
            ) : (
              <>
                <p className="o-note">
                  {p.eligible ? "Eligible, not generated yet." : "Not eligible yet. Mark them as checked in, or give them a role."}
                </p>
                <ActionButton action={issueOne.bind(null, p.id)} className="o-btn o-btn-primary" pending="Generating…" disabled={!p.eligible}>
                  Generate certificate
                </ActionButton>
              </>
            )}
          </section>

          <section className="o-card o-danger">
            <header className="o-card-head">
              <h2>Remove attendee</h2>
              <p>Deletes them from this event{p.certificateId ? ", along with their certificate" : ""}.</p>
            </header>
            <ActionButton
              action={deleteParticipant.bind(null, p.id)}
              className="o-btn o-btn-danger"
              pending="Removing…"
              confirm={`Remove ${p.name} from ${event.name}?`}
            >
              Remove
            </ActionButton>
          </section>
        </aside>
      </div>
    </>
  );
}
