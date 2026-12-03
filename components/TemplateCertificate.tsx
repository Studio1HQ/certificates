import type { TemplateDesign, TemplateField } from "@/lib/types";
import { fillTokens } from "@/lib/types";

const FONT: Record<TemplateField["font"], string> = {
  sans: "var(--font-geist), system-ui, sans-serif",
  serif: "var(--font-serif), Georgia, serif",
  script: "var(--font-script), cursive",
  mono: "var(--font-mono), ui-monospace, monospace",
};

const SHIFT: Record<TemplateField["align"], string> = { left: "0%", center: "-50%", right: "-100%" };

export function fieldStyle(f: TemplateField): React.CSSProperties {
  if (f.kind === "qr") {
    return {
      left: `${f.x}%`,
      top: `${f.y}%`,
      width: `${f.w}cqw`,
      height: `${f.w}cqw`,
      transform: "translate(-50%, -50%)",
    };
  }
  return {
    left: `${f.x}%`,
    top: `${f.y}%`,
    width: `${f.w}%`,
    transform: `translate(${SHIFT[f.align]}, -50%)`,
    fontFamily: FONT[f.font],
    fontSize: `${f.size}cqw`,
    fontWeight: f.weight,
    color: f.color,
    textAlign: f.align,
    textTransform: f.upper ? "uppercase" : "none",
    letterSpacing: `${f.spacing}em`,
  };
}

// A certificate drawn from an uploaded template: the image, with each placeholder filled in on top.
// Used for real certificates, the live preview and the template editor, so all three match exactly.
export function TemplateCertificate({
  template,
  values,
  qrSvg,
  label,
  id = "certificate",
  selectedId,
  onFieldPointerDown,
}: {
  template: TemplateDesign;
  values: Record<string, string>;
  qrSvg: string;
  label: string;
  id?: string;
  selectedId?: string | null;
  onFieldPointerDown?: (e: React.PointerEvent<HTMLDivElement>, field: TemplateField) => void;
}) {
  const editing = Boolean(onFieldPointerDown);
  return (
    <article
      className={`cert cert-custom${editing ? " is-editing" : ""}`}
      id={id}
      aria-label={label}
      style={{ aspectRatio: `${template.width} / ${template.height}` }}
    >
      <img className="cert-custom-bg" src={template.imageUrl} alt="" draggable={false} />
      {template.fields.map((f) => (
        <div
          key={f.id}
          className={`cert-field${f.kind === "qr" ? " cert-field-qr" : ""}${selectedId === f.id ? " is-selected" : ""}`}
          style={fieldStyle(f)}
          onPointerDown={onFieldPointerDown ? (e) => onFieldPointerDown(e, f) : undefined}
          data-field={editing ? f.label : undefined}
        >
          {f.kind === "qr" ? (
            qrSvg ? (
              <div className="cert-field-qr-code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            ) : (
              <div className="cert-field-qr-empty">QR</div>
            )
          ) : (
            fillTokens(f.text, values)
          )}
        </div>
      ))}
    </article>
  );
}
