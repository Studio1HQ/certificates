"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import QRCode from "qrcode";
import { deleteTemplate, saveTemplate, type FormState } from "@/app/organiser/actions";
import { TemplateCertificate } from "@/components/TemplateCertificate";
import { ActionButton, Message } from "@/components/organiser/forms";
import { FIELD_FONTS, TOKENS, type TemplateDesign, type TemplateField } from "@/lib/types";

const SAMPLE: Record<string, string> = {
  name: "Aarav Sharma",
  event: "Studio1 Hackathon 2027",
  event_date: "14 March 2027",
  issue_date: "16 March 2027",
  credential: "Certificate of Achievement",
  role: "Winner",
  award: "1st Place",
  venue: "Kolkata",
  id: "S1-2027-0042",
  hash: "4F2A-9C7E-1B3D-5A60",
  verify_url: "studio1hq.com/certificate/S1-2027-0042",
};

const PRESETS: { label: string; text: string; size: number; font?: TemplateField["font"]; kind?: "qr" }[] = [
  { label: "Participant name", text: "{name}", size: 5, font: "serif" },
  { label: "Event name", text: "{event}", size: 2.2 },
  { label: "Event date", text: "{event_date}", size: 1.4 },
  { label: "Issue date", text: "Date of issue: {issue_date}", size: 1.4 },
  { label: "Credential", text: "{credential}", size: 1.8 },
  { label: "Award", text: "{award}", size: 1.8 },
  { label: "Venue", text: "{venue}", size: 1.4 },
  { label: "Certificate ID", text: "Certificate ID: {id}", size: 1.1, font: "mono" },
  { label: "Verification hash", text: "Verification: {hash}", size: 1, font: "mono" },
  { label: "Verification link", text: "{verify_url}", size: 1, font: "mono" },
  { label: "Custom text", text: "For participating in {event}", size: 1.5 },
  { label: "QR code", text: "", size: 1, kind: "qr" },
];

const FONT_LABELS: Record<TemplateField["font"], string> = { sans: "Sans", serif: "Serif", script: "Script", mono: "Mono" };

const newId = () => Math.random().toString(36).slice(2, 10);

export function TemplateEditor({ template }: { template: TemplateDesign }) {
  const [name, setName] = useState(template.name);
  const [fields, setFields] = useState<TemplateField[]>(template.fields);
  const [selected, setSelected] = useState<string | null>(template.fields[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<FormState>(null);
  const [saving, startSave] = useTransition();
  const [qr, setQr] = useState("");
  const [guides, setGuides] = useState({ x: false, y: false });
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    QRCode.toString(`https://${SAMPLE.verify_url}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#00000000" } })
      .then(setQr)
      .catch(() => {});
  }, []);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = useCallback((id: string, patch: Partial<TemplateField>) => {
    setFields((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    setDirty(true);
    setState(null);
  }, []);

  // Arrow keys nudge the selected field; Shift moves further.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!selected) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const step = e.shiftKey ? 1 : 0.2;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(selected);
        return;
      }
      if (!d) return;
      e.preventDefault();
      setFields((list) =>
        list.map((f) =>
          f.id === selected ? { ...f, x: clamp(round(f.x + d[0])), y: clamp(round(f.y + d[1])) } : f,
        ),
      );
      setDirty(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  function onFieldPointerDown(e: React.PointerEvent<HTMLDivElement>, field: TemplateField) {
    e.preventDefault();
    setSelected(field.id);
    const rect = stage.current?.getBoundingClientRect();
    if (!rect) return;
    const start = { px: e.clientX, py: e.clientY, x: field.x, y: field.y };
    let moved = false;

    const move = (ev: PointerEvent) => {
      let x = start.x + ((ev.clientX - start.px) / rect.width) * 100;
      let y = start.y + ((ev.clientY - start.py) / rect.height) * 100;
      const snapX = field.align === "center" || field.kind === "qr" ? Math.abs(x - 50) < 0.8 : false;
      const snapY = Math.abs(y - 50) < 0.8;
      if (snapX) x = 50;
      if (snapY) y = 50;
      setGuides({ x: snapX, y: snapY });
      moved = true;
      setFields((list) => list.map((f) => (f.id === field.id ? { ...f, x: clamp(round(x)), y: clamp(round(y)) } : f)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setGuides({ x: false, y: false });
      if (moved) {
        setDirty(true);
        setState(null);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function add(label: string) {
    const p = PRESETS.find((x) => x.label === label);
    if (!p) return;
    const f: TemplateField = {
      id: newId(),
      kind: p.kind ?? "text",
      label: p.label,
      text: p.text,
      x: 50,
      y: 50,
      w: p.kind === "qr" ? 10 : 70,
      size: p.size,
      font: p.font ?? "sans",
      weight: 500,
      color: "#141414",
      align: "center",
      upper: false,
      spacing: 0,
    };
    setFields((list) => [...list, f]);
    setSelected(f.id);
    setDirty(true);
  }

  function remove(id: string) {
    setFields((list) => list.filter((f) => f.id !== id));
    setSelected((s) => (s === id ? null : s));
    setDirty(true);
  }

  function save() {
    startSave(async () => {
      const res = await saveTemplate(template.id, name, JSON.stringify(fields));
      setState(res);
      if (res?.ok) setDirty(false);
    });
  }

  const current = fields.find((f) => f.id === selected) ?? null;

  return (
    <div className="te">
      <div className="te-bar">
        <input className="o-input te-name" value={name} onChange={(e) => (setName(e.target.value), setDirty(true))} aria-label="Template name" />
        <div className="te-bar-actions">
          <Message state={state} />
          {dirty && !state ? <span className="te-unsaved">Unsaved changes</span> : null}
          <button type="button" className="o-btn o-btn-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? "Saving…" : dirty ? "Save template" : "Saved"}
          </button>
        </div>
      </div>

      <div className="te-body">
        <div className="te-canvas">
          <div className="te-stage" ref={stage} onPointerDown={(e) => e.target === e.currentTarget && setSelected(null)}>
            <TemplateCertificate
              template={{ ...template, fields }}
              values={SAMPLE}
              qrSvg={qr}
              label="Template preview"
              id="template-stage"
              selectedId={selected}
              onFieldPointerDown={onFieldPointerDown}
            />
            {guides.x ? <span className="te-guide te-guide-x" /> : null}
            {guides.y ? <span className="te-guide te-guide-y" /> : null}
          </div>
          <p className="o-note">
            Drag placeholders into place. Arrow keys nudge the selected one (hold Shift to move further). Sample details are shown;
            real certificates fill in each attendee&apos;s.
          </p>
        </div>

        <aside className="te-panel">
          <section className="te-section">
            <h3>Placeholders</h3>
            <ul className="te-layers">
              {fields.map((f) => (
                <li key={f.id}>
                  <button type="button" className={`te-layer${selected === f.id ? " is-active" : ""}`} onClick={() => setSelected(f.id)}>
                    <span className="te-layer-kind">{f.kind === "qr" ? "QR" : "T"}</span>
                    <span className="te-layer-name">{f.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <select className="o-select" value="" onChange={(e) => add(e.target.value)} aria-label="Add a placeholder">
              <option value="" disabled>
                + Add placeholder…
              </option>
              {PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
          </section>

          {current ? (
            <section className="te-section">
              <div className="te-section-head">
                <h3>{current.label}</h3>
                <button type="button" className="te-remove" onClick={() => remove(current.id)}>
                  Remove
                </button>
              </div>

              <label className="o-field">
                <span>Label</span>
                <input className="o-input" value={current.label} onChange={(e) => update(current.id, { label: e.target.value })} />
              </label>

              {current.kind === "text" ? (
                <>
                  <label className="o-field">
                    <span>Text</span>
                    <textarea className="o-input" rows={2} value={current.text} onChange={(e) => update(current.id, { text: e.target.value })} />
                  </label>
                  <div className="te-tokens" aria-label="Insert a token">
                    {TOKENS.map((t) => (
                      <button
                        key={t.token}
                        type="button"
                        title={t.label}
                        onClick={() => update(current.id, { text: `${current.text}${current.text && !current.text.endsWith(" ") ? " " : ""}${t.token}` })}
                      >
                        {t.token}
                      </button>
                    ))}
                  </div>

                  <div className="te-grid">
                    <label className="o-field">
                      <span>Font</span>
                      <select className="o-select" value={current.font} onChange={(e) => update(current.id, { font: e.target.value as TemplateField["font"] })}>
                        {FIELD_FONTS.map((f) => (
                          <option key={f} value={f}>
                            {FONT_LABELS[f]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="o-field">
                      <span>Weight</span>
                      <select className="o-select" value={current.weight} onChange={(e) => update(current.id, { weight: Number(e.target.value) as 400 | 500 | 700 })}>
                        <option value={400}>Regular</option>
                        <option value={500}>Medium</option>
                        <option value={700}>Bold</option>
                      </select>
                    </label>
                  </div>

                  <Range label="Size" value={current.size} min={0.5} max={12} step={0.1} onChange={(v) => update(current.id, { size: v })} />
                  <Range label="Box width" value={current.w} min={5} max={100} step={1} suffix="%" onChange={(v) => update(current.id, { w: v })} />
                  <Range label="Letter spacing" value={current.spacing} min={-0.1} max={0.5} step={0.01} suffix="em" onChange={(v) => update(current.id, { spacing: v })} />

                  <div className="te-grid">
                    <label className="o-field">
                      <span>Colour</span>
                      <span className="te-color">
                        <input type="color" value={current.color} onChange={(e) => update(current.id, { color: e.target.value })} />
                        <input className="o-input o-mono" value={current.color} onChange={(e) => /^#[0-9a-f]{0,6}$/i.test(e.target.value) && update(current.id, { color: e.target.value })} />
                      </span>
                    </label>
                    <div className="o-field">
                      <span>Align</span>
                      <div className="te-seg" role="group" aria-label="Align">
                        {(["left", "center", "right"] as const).map((a) => (
                          <button key={a} type="button" className={current.align === a ? "is-on" : ""} onClick={() => update(current.id, { align: a })}>
                            {a[0].toUpperCase() + a.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <label className="o-check te-check">
                    <input type="checkbox" checked={current.upper} onChange={(e) => update(current.id, { upper: e.target.checked })} />
                    <span>
                      <strong>Uppercase</strong>
                    </span>
                  </label>
                </>
              ) : (
                <Range label="QR size" value={current.w} min={4} max={30} step={0.5} suffix="%" onChange={(v) => update(current.id, { w: v })} />
              )}

              <div className="te-grid">
                <label className="o-field">
                  <span>X position</span>
                  <input className="o-input" type="number" step={0.1} value={current.x} onChange={(e) => update(current.id, { x: clamp(Number(e.target.value)) })} />
                </label>
                <label className="o-field">
                  <span>Y position</span>
                  <input className="o-input" type="number" step={0.1} value={current.y} onChange={(e) => update(current.id, { y: clamp(Number(e.target.value)) })} />
                </label>
              </div>
            </section>
          ) : (
            <section className="te-section">
              <p className="o-note">Select a placeholder on the design to style it.</p>
            </section>
          )}

          <section className="te-section te-danger">
            <ActionButton
              action={deleteTemplate.bind(null, template.id)}
              className="o-btn o-btn-danger"
              pending="Deleting…"
              confirm="Delete this template? Events using it will switch back to the Studio1 design."
            >
              Delete template
            </ActionButton>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Range({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="o-field te-range">
      <span>
        {label} <em>{Number(value.toFixed(2))}{suffix}</em>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0));
