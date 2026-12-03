import { notFound } from "next/navigation";
import { deleteParticipant, emailOne, issueOne, setRevoked } from "@/app/organiser/actions";
import { Avatar } from "@/components/organiser/AttendeeTable";
import { Crumbs, eventCrumbs } from "@/components/organiser/Crumbs";
import { ActionButton } from "@/components/organiser/forms";
import { ParticipantForm } from "@/components/organiser/ParticipantForm";
import { getEvent, getParticipant } from "@/lib/data";
import { emailConfigured } from "@/lib/email";
import { credentialName, eventTitle, formatDate, ROLE_LABELS } from "@/lib/types";

export const metadata = { title: "Attendee" };

const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {d}
  </svg>
);

export default async function ParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  const p = await getParticipant(Number((await params).id));
  if (!p) notFound();
  const event = await getEvent(p.eventId);
  if (!event) notFound();
  const mail = emailConfigured();

  return (
    <>
      <Crumbs items={eventCrumbs(event, { label: p.name })} />

      <header className="o-phead">
        <Avatar name={p.name} size={64} hash={p.avatarHash} />
        <div className="o-phead-main">
          <h1>{p.name}</h1>
          <p>{p.email}</p>
          <div className="o-phead-chips">
            <span className="o-chip o-chip-role">{ROLE_LABELS[p.role]}</span>
            <span className={`o-status${p.checkedIn ? " is-on" : ""}`}>{p.checkedIn ? "Attended" : "Registered"}</span>
            {p.certificateId ? (
              <span className={`o-status${p.revoked ? " is-bad" : " is-on"}`}>{p.revoked ? "Certificate revoked" : "Certificate issued"}</span>
            ) : null}
          </div>
        </div>
        <div className="o-phead-event">
          <span>Event</span>
          <strong>{eventTitle(event)}</strong>
          <small>{formatDate(event.startsOn)}</small>
        </div>
      </header>

      <div className="o-split">
        <section className="o-card o-pform">
          <header className="o-card-head">
            <h2>Details</h2>
            <p>Changes save to the database. Changing the name also updates their certificate.</p>
          </header>
          <ParticipantForm p={p} />
        </section>

        <aside className="o-side">
          <section className="o-card o-pcert">
            <header className="o-card-head">
              <h2>Certificate</h2>
              <p>{credentialName(p.role)}</p>
            </header>

            {p.certificateId ? (
              <>
                <div className="o-pcert-id">
                  <span>Certificate ID</span>
                  <strong>{p.certificateId}</strong>
                  <span className={`o-status${p.revoked ? " is-bad" : " is-on"}`}>{p.revoked ? "Revoked" : "Valid"}</span>
                </div>
                <dl className="o-dl">
                  <div>
                    <dt>Email</dt>
                    <dd>{p.emailStatus === "sent" ? (p.opened ? "Opened" : "Sent") : p.emailStatus === "failed" ? "Failed" : "Not sent"}</dd>
                  </div>
                </dl>
                <div className="o-pcert-actions">
                  <a href={`/certificate/${p.certificateId}`} target="_blank" className="o-btn">
                    <Icon d={<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />} />
                    View certificate
                  </a>
                  {!p.revoked ? (
                    <ActionButton
                      action={emailOne.bind(null, event.id, p.certificateId)}
                      className="o-btn"
                      pending="Sending…"
                      disabled={!mail}
                      confirmTitle="Email this certificate?"
                      confirm={`${p.name} will get an email with a link to their certificate.`}
                      confirmLabel="Send email"
                    >
                      <Icon d={<path d="M22 6 12 13 2 6M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />} />
                      {p.emailStatus === "sent" ? "Email again" : "Email"}
                    </ActionButton>
                  ) : null}
                  <ActionButton
                    action={setRevoked.bind(null, p.certificateId, !p.revoked)}
                    className={p.revoked ? "o-btn" : "o-btn o-btn-outline-danger"}
                    pending="Saving…"
                    confirmTitle={p.revoked ? "Restore this certificate?" : "Revoke this certificate?"}
                    confirm={
                      p.revoked
                        ? "Its verification page will show it as valid again."
                        : "Its verification page will show that it's no longer valid. You can restore it later."
                    }
                    confirmLabel={p.revoked ? "Restore" : "Revoke"}
                    danger={!p.revoked}
                  >
                    {p.revoked ? "Restore" : "Revoke"}
                  </ActionButton>
                </div>
                {!mail ? <p className="o-note">Email isn&apos;t set up yet, so certificates can&apos;t be emailed.</p> : null}
              </>
            ) : (
              <>
                <p className="o-pcert-empty">
                  {p.eligible ? "They qualify, but a certificate hasn't been generated yet." : "Not eligible yet. Mark them as attended, or give them a role other than participant."}
                </p>
                <ActionButton action={issueOne.bind(null, p.id)} className="o-btn o-btn-primary" pending="Generating…" disabled={!p.eligible}>
                  Generate certificate
                </ActionButton>
              </>
            )}
          </section>

          <section className="o-card o-pdanger">
            <div>
              <h2>Remove attendee</h2>
              <p>Deletes them from this event{p.certificateId ? ", along with their certificate" : ""}.</p>
            </div>
            <ActionButton
              action={deleteParticipant.bind(null, p.id)}
              className="o-btn o-btn-outline-danger"
              pending="Removing…"
              confirmTitle={`Remove ${p.name}?`}
              confirm={`They'll be removed from ${eventTitle(event)}${p.certificateId ? ", along with their certificate" : ""}. This can't be undone.`}
              confirmLabel="Remove"
              danger
            >
              Remove
            </ActionButton>
          </section>
        </aside>
      </div>
    </>
  );
}
