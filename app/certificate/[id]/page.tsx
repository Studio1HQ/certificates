import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Brand } from "@/components/Brand";
import { SecretLogo } from "@/components/SecretLogo";
import { ThemeToggle } from "@/components/organiser/ThemeToggle";
import { Certificate, VerifiedTick } from "@/components/Certificate";
import { CertificateActions } from "@/components/CertificateActions";
import { CertificateSwitch } from "@/components/CertificateSwitch";
import { TrackView } from "@/components/TrackView";
import { isAdmin } from "@/lib/admin-session";
import { getCertificate, personCertificates } from "@/lib/data";
import { getOrigin } from "@/lib/site";
import { studio1Links } from "@/lib/studio1";
import { credentialName, formatDate, formatIssued, isVenue, ROLE_LABELS, shortHash } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

// Until its event is live, a certificate opens only for a signed-in organiser.
async function visible(id: string) {
  const cert = await getCertificate(id);
  return cert && (cert.event.published || (await isAdmin())) ? cert : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cert = await visible((await params).id);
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
  const cert = await visible((await params).id);
  if (!cert) notFound();
  const { event } = cert;
  const revoked = Boolean(cert.revokedAt);
  const date = event.startsOn ? formatDate(event.startsOn) : "";
  const issued = formatIssued(cert.issuedAt);
  const credential = credentialName(cert.role);

  // The switch is an extra: the certificate still opens if this lookup fails.
  const all = await personCertificates(cert.id).catch(() => []);
  const others = all.some((c) => c.id !== cert.id);

  const url = `${await getOrigin()}/certificate/${cert.id}`;
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: "#111111", light: "#00000000" },
  });

  const rows: [string, string][] = [
    ["Certificate ID", cert.id],
    ...(cert.role !== "participant" ? ([["Role", cert.award ? `${ROLE_LABELS[cert.role]} · ${cert.award}` : ROLE_LABELS[cert.role]]] as [string, string][]) : []),
    ["Issued on", issued],
    ...(cert.verificationHash ? ([["Verification hash", shortHash(cert.verificationHash)]] as [string, string][]) : []),
  ];

  const logos = [
    { title: "Hosted in", list: event.partners.filter((p) => isVenue(event, p.name)) },
    { title: "In collaboration with", list: event.partners.filter((p) => !isVenue(event, p.name)) },
  ];

  const links = studio1Links("certificate");
  const hasAbout = event.tagline || event.summary || event.sessions.length || event.hosts.length || event.partners.length;

  const details = (
    <dl className="details">
      <div>
        <dt>Status</dt>
        <dd className={revoked ? "status-bad" : "status-ok"}>{revoked ? "Revoked" : "Valid · verified"}</dd>
      </div>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd className={k === "Certificate ID" || k === "Verification hash" ? "mono" : undefined}>{v}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <main className="verify">
      <nav className="verify-nav">
        <SecretLogo href="/" className="verify-brand">
          <Brand label="Studio1 Certification" />
        </SecretLogo>
        <div className="verify-nav-actions">
          <Link href="/" className="btn-ghost verify-nav-link">
            <span>
              Find another<span className="long"> certificate</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </nav>

      <div className="vc">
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

        {others ? <CertificateSwitch current={cert} options={all} /> : null}

        {!revoked ? (
          <>
            <TrackView key={`view-${cert.id}`} id={cert.id} />
            <CertificateActions
              key={cert.id}
              name={cert.name}
              id={cert.id}
              url={url}
              issuedAt={cert.issuedAt}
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
      </section>

      <div className={`cert-frame${revoked ? " is-revoked" : ""}`}>
        <Certificate cert={cert} qrSvg={qrSvg} verifyUrl={url} />
      </div>

      <section className="vc-info">
        {details}
        {hasAbout ? (
          <>
            <button type="button" className="vc-about" popoverTarget="about-event">
              About the event
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M8 5l5 5-5 5" />
              </svg>
            </button>
            <div className="about panel" id="about-event" popover="auto">
              <div className="about-head">
                <h2>{event.name}</h2>
                <button type="button" className="share-close" aria-label="Close" popoverTarget="about-event" popoverTargetAction="hide">
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>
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
            </div>
          </>
        ) : null}
        <p className="next">
          More from Studio1: <a href={links.hackathons}>hackathons</a> and <a href={links.community}>community</a>
        </p>
      </section>
      </div>
    </main>
  );
}
