import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Brand } from "@/components/Brand";
import { Certificate, CertifiedTab, VerifiedTick } from "@/components/Certificate";
import { CertificateActions } from "@/components/CertificateActions";
import { EVENT } from "@/lib/event";
import { findById } from "@/lib/recipients";
import { getOrigin } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const recipient = findById(id);
  if (!recipient) return { title: "Certificate not found" };
  const title = `${recipient.name} · ${EVENT.name}`;
  const description = `Verified Studio1 certificate of participation issued to ${recipient.name} for ${EVENT.name}, ${EVENT.date}. Certificate ID ${recipient.id}.`;
  return {
    title,
    description,
    alternates: { canonical: `/certificate/${recipient.id}` },
    openGraph: { title, description, url: `/certificate/${recipient.id}` },
    twitter: { title, description },
    robots: { index: false, follow: false },
  };
}

export default async function CertificatePage({ params }: Props) {
  const { id } = await params;
  const recipient = findById(id);
  if (!recipient) notFound();

  const url = `${await getOrigin()}/certificate/${recipient.id}`;
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 0,
    color: { dark: "#111111", light: "#00000000" },
  });

  const details: [string, string][] = [
    ["Recipient", recipient.name],
    ["Certificate ID", recipient.id],
    ["Credential", "Certificate of Participation"],
    ["Event", EVENT.name],
    ["Date", recipient.date || EVENT.date],
    ["Venue", recipient.place || EVENT.venue],
    ["Issued by", "Studio1"],
    ["Hosted by", EVENT.hosts.map((h) => h.name).join(" & ")],
    ["In partnership with", EVENT.partner],
  ];

  return (
    <main className="verify">
      <nav className="verify-nav">
        <Link href="/" aria-label="Studio1 Certification home">
          <Brand label="Studio1 Certification" />
        </Link>
        <Link href="/" className="verify-nav-link">
          Find another certificate
        </Link>
      </nav>

      <section className="verify-hero">
        <h1>
          {recipient.name}
          <span className="vtick" tabIndex={0} role="img" aria-label="Verified by Studio1" data-tip="Verified by Studio1">
            <VerifiedTick id="hero-tick" />
          </span>
        </h1>
        <p>
          Awarded a Certificate of Participation for <strong>{EVENT.name}</strong>, hosted by Studio1
          on {recipient.date || EVENT.date} at {recipient.place || EVENT.venue}.
        </p>
      </section>

      <div className="cert-frame">
        <Certificate data={recipient} qrSvg={qrSvg} />
      </div>

      <CertificateActions name={recipient.name} id={recipient.id} url={url} />

      <section className="verify-grid">
        <article className="panel">
          <h2>About the event</h2>
          <p className="panel-tagline">{EVENT.tagline}.</p>
          <p>{EVENT.summary}</p>
          <h3>Sessions</h3>
          <ul className="chips">
            {EVENT.sessions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <h3>Hosted by</h3>
          <ul className="hosts">
            {EVENT.hosts.map((h) => (
              <li key={h.name}>
                <img className="host-photo" src={h.photo} alt={h.name} width={52} height={52} />
                <span>
                  <strong>{h.name}</strong>
                  <small>{h.role}</small>
                </span>
              </li>
            ))}
          </ul>
          <div className="panel-partners">
            <span>In partnership with</span>
            <img src="/partners/rccacm.png" alt="RCCIIT ACM Student Chapter" className="pp-acm" />
            <img src="/partners/rcciit.png" alt="RCCIIT" className="pp-rcciit" />
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <h2>Credential details</h2>
            <CertifiedTab />
          </div>
          <dl className="details">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={k === "Certificate ID" ? "mono" : undefined}>{v}</dd>
              </div>
            ))}
            <div>
              <dt>Status</dt>
              <dd className="status-ok">Valid · verified</dd>
            </div>
          </dl>
        </article>
      </section>

      <footer className="verify-foot">
        This page is the official record of this certificate. Scan the QR code on the certificate, or
        open this link, to confirm it was issued by Studio1.
      </footer>
    </main>
  );
}
