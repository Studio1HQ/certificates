import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Certificate } from "@/components/Certificate";
import { deleteParticipant, emailOne, issueOne, setRevoked } from "@/app/organiser/actions";
import { Avatar } from "@/components/organiser/AttendeeTable";
import { BackLink } from "@/components/organiser/BackLink";
import { ActionButton } from "@/components/organiser/forms";
import { ParticipantForm } from "@/components/organiser/ParticipantForm";
import { PersonSwitch } from "@/components/organiser/PersonSwitch";
import { getCertificate, getEvent, getParticipant, personRoles } from "@/lib/data";
import { emailConfigured } from "@/lib/email";
import { getOrigin } from "@/lib/site";
import { certificateFor, credentialName, eventTitle, formatDate, ROLE_LABELS } from "@/lib/types";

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
  const roles = await personRoles(p.eventId, p.email);
  const cert = p.certificateId ? await getCertificate(p.certificateId) : null;
  const url = cert ? `${await getOrigin()}/certificate/${cert.id}` : "";
  const qr = cert ? await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#111111", light: "#00000000" } }) : "";

  return (
    <>
      <BackLink href={`/organiser/events/${event.id}`} label={eventTitle(event)} />

      <header className="o-phead">
        <Avatar name={p.name} size={48} hash={p.avatarHash} />
        <div>
          <h1>{p.name}</h1>
          <p>{[ROLE_LABELS[p.role], p.award, p.checkedIn ? "Attended" : "Registered", formatDate(event.startsOn)].filter(Boolean).join(" · ")}</p>
        </div>
      </header>

      <div className="o-split">
        <section className="o-card">
          <header className="o-card-head o-card-pick">
            <div>
              <h2>Certificate</h2>
              <p>{credentialName(p.role)}</p>
            </div>
            {roles.length > 1 ? <PersonSwitch id={p.id} options={roles.map((r) => ({ id: r.id, label: certificateFor(r.role, r.award) }))} /> : null}
          </header>

          {p.certificateId ? (
            <>
              {cert ? (
                <div className="o-preview-frame">
                  <Certificate cert={cert} qrSvg={qr} verifyUrl={url} />
                </div>
              ) : null}
              <dl className="o-dl">
                <div>
                  <dt>Certificate ID</dt>
                  <dd>{p.certificateId}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd className={p.revoked ? "is-bad" : undefined}>{p.revoked ? "Revoked" : "Valid"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{p.emailStatus === "sent" ? (p.opened ? "Opened" : "Sent") : p.emailStatus === "failed" ? "Failed" : "Not sent"}</dd>
                </div>
              </dl>
              <div className="o-actions">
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
                  className={p.revoked ? "o-btn" : "o-btn o-btn-danger"}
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
              {!mail ? <p className="o-hint">Email isn&apos;t set up yet, so certificates can&apos;t be emailed.</p> : null}
            </>
          ) : (
            <>
              <p className="o-modal-text">
                {p.eligible
                  ? "They qualify, but a certificate hasn't been generated yet."
                  : "Not eligible yet. Mark them as attended, or give them a role other than participant."}
              </p>
              <ActionButton action={issueOne.bind(null, p.id)} className="o-btn o-btn-primary" pending="Generating…" disabled={!p.eligible}>
                Generate certificate
              </ActionButton>
            </>
          )}
        </section>

        <aside>
          <section className="o-card">
            <header className="o-card-head">
              <h2>Details</h2>
              <p>Changing the name also updates their certificate.</p>
            </header>
            <ParticipantForm key={p.id} p={p} />
          </section>

          <section className="o-card o-card-row">
            <header>
              <h2>Remove attendee</h2>
              <p>Deletes them from this event{p.certificateId ? ", along with their certificate" : ""}.</p>
            </header>
            <ActionButton
              action={deleteParticipant.bind(null, p.id)}
              className="o-btn o-btn-danger"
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
