import { credentialLine, credentialSubtitle, formatIssued, tokenValues, type CertificateRecord } from "@/lib/types";
import { TemplateCertificate } from "@/components/TemplateCertificate";
import { LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";
import { CertStrip } from "@/components/CertStrip";

// Scalloped verification badge (24×24) with a check.
const BADGE =
  "M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91C2.64 9.33 1.75 10.57 1.75 12s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z";
const CHECK = "M8.4 12.3l2.5 2.5 4.9-5.2";

export function VerifiedTick({ className, id = "vt" }: { className?: string; id?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <path d={BADGE} fill={`url(#${id}-g)`} />
      <path d={CHECK} fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CertifiedTab() {
  return (
    <span className="certified-tab">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={BADGE} fill="#ffffff" />
        <path d={CHECK} fill="none" stroke="#ea580c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Studio1 Certified
    </span>
  );
}

export function Certificate({ cert, qrSvg, verifyUrl = "" }: { cert: CertificateRecord; qrSvg: string; verifyUrl?: string }) {
  const { event } = cert;

  // Events can use an uploaded template instead of the Studio1 design.
  if (cert.template) {
    return (
      <TemplateCertificate
        template={cert.template}
        values={tokenValues(cert, verifyUrl)}
        qrSvg={qrSvg}
        label={`Studio1 certificate for ${cert.name}`}
      />
    );
  }

  return (
    <article className="cert" id="certificate" aria-label={`Studio1 certificate for ${cert.name}`}>
      <CertStrip />

      <div className="cert-main">
        <div className="cert-top">
        <header className="cert-head">
          <svg viewBox="0 0 160 160" className="cert-head-mark" aria-hidden="true">
            <path d={LOGO_INNER} fill="#ffffff" />
            <path fillRule="evenodd" d={LOGO_OUTER} fill="#f97316" />
          </svg>
          <span className="cert-head-name">Studio1</span>
          <span className="cert-head-label">Certification</span>
        </header>

        <div className="cert-block">
          <h2 className="cert-title">Certificate</h2>
          <p className="cert-sub">Of {credentialSubtitle(cert.role)}</p>
        </div>
        </div>

        <div className="cert-details">
          <p className="cert-body">This certificate is proudly presented to</p>
          <p className="cert-name">{cert.name}</p>

          <p className="cert-body cert-gap">{credentialLine(cert.role, cert.award)}</p>
          <p className="cert-event">{event.name}</p>
          {event.description ? <p className="cert-body cert-desc">{event.description}</p> : null}

          <p className="cert-body cert-gap">
            Date of issue: <strong>{formatIssued(cert.issuedAt)}</strong>
          </p>
        </div>
      </div>


      <aside className="cert-verify">
        <svg className="cert-emblem" viewBox="0 0 160 186" role="img" aria-label="Studio1 Certified">
          <defs>
            {/* Pressed into the paper: shadow along the inner top edge, light lip underneath. */}
            <filter id="engrave" x="-5%" y="-5%" width="110%" height="110%">
              <feOffset in="SourceAlpha" dy="2.4" result="shift" />
              <feGaussianBlur in="shift" stdDeviation="1.8" result="blur" />
              <feComposite in="SourceAlpha" in2="blur" operator="out" result="edge" />
              <feFlood floodColor="#7c2d12" floodOpacity="0.6" />
              <feComposite in2="edge" operator="in" result="shadow" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="shadow" />
              </feMerge>
            </filter>
            <linearGradient id="engrave-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f97316" />
              <stop offset="1" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <path fillRule="evenodd" d={LOGO_OUTER} fill="#ffffff" transform="translate(0 1.4)" />
          <path fillRule="evenodd" d={LOGO_OUTER} fill="url(#engrave-fill)" filter="url(#engrave)" />
          <text x="4" y="185" fontSize="21" textLength="152" lengthAdjust="spacing" fill="#ffffff">
            CERTIFIED
          </text>
          <text x="4" y="184" fontSize="21" textLength="152" lengthAdjust="spacing" fill="#c2410c" filter="url(#engrave)">
            CERTIFIED
          </text>
        </svg>
        <div
          className="cert-qr"
          role="img"
          aria-label="QR code linking to this certificate's verification page"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        {event.showPartnerLogos && event.partners.length ? (
          <div className="cert-partners">
            {event.partners.slice(0, 3).map((p, i) => (
              <img key={p.name} className={i === 0 ? "cert-partner cert-partner-lead" : "cert-partner"} src={p.logo} alt={p.name} />
            ))}
          </div>
        ) : null}
      </aside>
    </article>
  );
}
