import { ImageResponse } from "next/og";
import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "@/components/brand-paths";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 160 160">
          <path d={LOGO_INNER} fill="#ffffff" />
          <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
        </svg>
      </div>
    ),
    size,
  );
}
