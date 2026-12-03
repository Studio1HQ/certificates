import { ImageResponse } from "next/og";
import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";

export const alt = "Studio1 Certification · Verified certificates for Studio1 events";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          color: "#111111",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="112" height="112" viewBox="0 0 160 160">
            <path d={LOGO_INNER} fill="#ffffff" />
            <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
          </svg>
          <div style={{ display: "flex", fontSize: 84, letterSpacing: "-0.04em" }}>
            <span style={{ fontWeight: 700 }}>Studio1</span>
            <span style={{ marginLeft: 22, fontWeight: 500 }}>Certification</span>
          </div>
        </div>
        <div style={{ marginTop: 36, fontSize: 32, color: "#5e5a55" }}>
          Verified certificates for Studio1 events
        </div>
      </div>
    ),
    size,
  );
}
