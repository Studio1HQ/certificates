import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "./brand-paths";

export function Brand({
  tone = "dark",
  label = "Studio1",
}: {
  tone?: "dark" | "light";
  label?: string;
}) {
  return (
    <span className={`brand brand-${tone}`}>
      <svg viewBox="0 0 160 160" className="brand-mark" aria-hidden="true">
        <path d={LOGO_INNER} fill="#ffffff" />
        <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
      </svg>
      <span>{label}</span>
    </span>
  );
}
