import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Brand } from "@/components/Brand";
import { SecretLogo } from "@/components/SecretLogo";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";
import { Certificate, CertifiedTab, VerifiedTick } from "@/components/Certificate";
import { CertificateActions } from "@/components/CertificateActions";
import { TrackView } from "@/components/TrackView";
import { VerifyGlow } from "@/components/VerifyGlow";
import { getCertificate } from "@/lib/data";
import { getOrigin } from "@/lib/site";
import { credentialName, formatDate, formatIssued, isVenue, ROLE_LABELS, shortHash } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cert = await getCertificate((await params).id);
  if (!cert) return { title: "Certificate not found" };
  const title = `${cert.name} · ${cert.event.name}`;
  const description = `Verified Studio1 ${credentialName(cert.role).toLowerCase()} issued to ${cert.name} for ${cert.event.name}${cert.event.startsOn ? `, ${formatDate(cert.event.startsOn)}` : ""}. Certificate ID ${cert.id}.`;
  return {
    title,
    description,
    alternates: { canonical: `/certificate/${cert.id}` },
    openGraph: { title, description, url: `/certificate/${cert.id}` },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false, follow: false },
  };
}

export default async function CertificatePage({ params }: Props) {
  const cert = await getCertificate((await params).id);
  if (!cert) notFound();
  const { event } = cert;
  const revoked = Boolean(cert.revokedAt);
  const date = event.startsOn ? formatDate(event.startsOn) : "";
  const issued = formatIssued(cert.issuedAt);
  const credential = credentialName(cert.role);

  const url = `${await getOrigin()}/certificate/${cert.id}`;
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: "#111111", light: "#00000000" },
  });

  // "A, B & C", with non-breaking spaces so a name never splits across two lines
  const hostNames = event.hosts.map((h) => h.name.replace(/ /g, "\u00a0")).join(", ").replace(/, ([^,]*)$/, "\u00a0& $1");

  const details: [string, string][] = [
    ["Recipient", cert.name],
    ["Certificate ID", cert.id],
    ["Credential", credential],
    ...(cert.role !== "participant" ? ([["Role", cert.award ? `${ROLE_LABELS[cert.role]} · ${cert.award}` : ROLE_LABELS[cert.role]]] as [string, string][]) : []),
    ["Event", event.name],
    ["Event date", date || "To be confirmed"],
    ["Issued on", issued],
    ...(event.venue ? ([["Venue", event.venue]] as [string, string][]) : []),
    ["Issued by", "Studio1"],
    ...(cert.verificationHash ? ([["Verification hash", shortHash(cert.verificationHash)]] as [string, string][]) : []),
    ...(hostNames ? ([["Hosted by", hostNames]] as [string, string][]) : []),
    ...(event.partner && !isVenue(event, event.partner) ? ([["In collaboration with", event.partner]] as [string, string][]) : []),
  ];

  const logos = [
    { title: "Hosted in", list: event.partners.filter((p) => isVenue(event, p.name)) },
    { title: "In collaboration with", list: event.partners.filter((p) => !isVenue(event, p.name)) },
  ];

  const hasAbout = event.tagline || event.summary || event.sessions.length || event.hosts.length || event.partners.length;

  return (
    <main className="verify">
      {!revoked ? <VerifyGlow /> : null}
      <nav className="verify-nav">
        <SecretLogo href="/" className="verify-brand">
          <Brand label="Studio1 Certification" />
        </SecretLogo>
        <div className="verify-nav-actions">
          <Link href="/" className="btn-primary verify-nav-link">
            Find another certificate
          </Link>
          <ThemeToggle />
        </div>
      </nav>

      <section className="verify-hero">
        <h1>
          {cert.name}
          {!revoked ? (
            <span className="vtick" tabIndex={0} role="img" aria-label="Verified by Studio1" data-tip="Verified by Studio1">
              <VerifiedTick id="hero-tick" />
            </span>
          ) : null}
        </h1>
        {revoked ? (
          <p className="verify-revoked" role="alert">
            This certificate was revoked by Studio1 and is no longer valid.
          </p>
        ) : (
          <p>
            Awarded a {credential} for <strong>{event.name}</strong>, hosted by Studio1{date ? ` on ${date}` : ""}
            {event.venue ? ` at ${event.venue}` : ""}.
          </p>
        )}
      </section>

      <div className={`cert-frame${revoked ? " is-revoked" : ""}`}>
        <Certificate cert={cert} qrSvg={qrSvg} verifyUrl={url} />
      </div>

      {!revoked ? (
        <>
          <TrackView id={cert.id} />
          <CertificateActions
            name={cert.name}
            id={cert.id}
            url={url}
            share={{
              event: event.name,
              venue: event.venue,
              partner: event.partner,
              hosts: event.hosts.map((h) => h.name),
              credential,
              kind: event.kind,
              role: cert.role,
              roleLabel: ROLE_LABELS[cert.role],
              award: cert.award,
              sessions: event.sessions,
            }}
          />
        </>
      ) : null}

      <section className={`verify-grid${hasAbout ? "" : " verify-grid-single"}`}>
        {hasAbout ? (
          <article className="panel">
            <h2>About the event</h2>
            {event.tagline ? <p className="panel-tagline">{event.tagline.replace(/\.?$/, ".")}</p> : null}
            {event.summary ? <p>{event.summary}</p> : null}
            {event.sessions.length ? (
              <>
                <h3>{event.kind === "hackathon" ? "Themes" : "Sessions"}</h3>
                <ul className="chips">
                  {event.sessions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {event.hosts.length ? (
              <>
                <h3>Hosted by</h3>
                <ul className="hosts">
                  {event.hosts.map((h) => (
                    <li key={h.name}>
                      {h.photo ? <img className="host-photo" src={h.photo} alt={h.name} width={52} height={52} /> : null}
                      <span>
                        <strong>{h.name}</strong>
                        {h.role ? <small>{h.role}</small> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {logos.map(({ title, list }) =>
              list.length ? (
                <div className="collab" key={title}>
                  <h3>{title}</h3>
                  <ul className="collab-list">
                    {list.map((p) => (
                      <li key={p.name}>
                        <span className="collab-logo">
                          <img src={p.logo} alt="" />
                        </span>
                        <span className="collab-name">{p.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </article>
        ) : null}

        <article className="panel">
          <div className="panel-head">
            <h2>Credential details</h2>
            {!revoked ? <CertifiedTab /> : null}
          </div>
          <dl className="details">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={k === "Certificate ID" || k === "Verification hash" ? "mono" : undefined}>{v}</dd>
              </div>
            ))}
            <div>
              <dt>Status</dt>
              <dd className={revoked ? "status-bad" : "status-ok"}>{revoked ? "Revoked" : "Valid · verified"}</dd>
            </div>
          </dl>
        </article>
      </section>

      <footer className="verify-foot">
        This page is the official record of this certificate. Scan the QR code on the certificate, or open this link, to confirm it was
        issued by Studio1.
      </footer>
    </main>
  );
}
