import { ImageResponse } from "next/og";
import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";
import { getCertificate } from "@/lib/data";
import { credentialName, formatDate } from "@/lib/types";

export const alt = "Verified Studio1 certificate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The preview shown when a certificate link is shared on LinkedIn, X, WhatsApp or Slack.
export default async function CertificateCard({ params }: { params: Promise<{ id: string }> }) {
  const found = await getCertificate((await params).id).catch(() => null);
  const cert = found?.event.published ? found : null; // nothing about a draft event's certificates is public
  const valid = cert && !cert.revokedAt;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", color: "#111111" }}>
        <div
          style={{
            width: 28,
            height: "100%",
            display: "flex",
            background: `linear-gradient(180deg, #fdba74, ${BRAND_ORANGE} 50%, #ea580c)`,
          }}
        />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="52" height="52" viewBox="0 0 160 160">
              <path d={LOGO_INNER} fill="#ffffff" />
              <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
            </svg>
            <div style={{ display: "flex", fontSize: 34, letterSpacing: "-0.03em" }}>
              <span style={{ fontWeight: 700 }}>Studio1</span>
              <span style={{ marginLeft: 12, color: "#57534e" }}>Certification</span>
            </div>
          </div>

          {cert ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 26, letterSpacing: "0.14em", textTransform: "uppercase", color: "#ea580c", fontWeight: 600 }}>
                {credentialName(cert.role)}
              </div>
              <div style={{ display: "flex", marginTop: 18, fontSize: 76, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
                {cert.name}
              </div>
              <div style={{ display: "flex", marginTop: 22, fontSize: 34, color: "#3f3f46" }}>
                {cert.event.startsOn ? `${cert.event.name} · ${formatDate(cert.event.startsOn)}` : cert.event.name}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, letterSpacing: "-0.04em" }}>Certificate not found</div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 26, color: "#71717a" }}>
            <div style={{ display: "flex", fontFamily: "monospace" }}>{cert?.id ?? ""}</div>
            {cert ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 20px",
                  borderRadius: 999,
                  background: valid ? "#fff7ed" : "#fef2f2",
                  color: valid ? "#c2410c" : "#b91c1c",
                  fontWeight: 600,
                }}
              >
                {valid ? (
                  <svg width="26" height="26" viewBox="0 0 24 24">
                    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#c2410c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
                {valid ? "Verified by Studio1" : "Revoked"}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
