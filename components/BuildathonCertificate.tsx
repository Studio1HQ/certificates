/* eslint-disable @next/next/no-img-element */
import localFont from "next/font/local";
import type { CSSProperties } from "react";
import { trackName, formatIssued, nameSize, ROLE_LABELS, type CertificateRecord } from "@/lib/types";

// Buildathon 2026 certificate: orange contour panel with the Victoria Memorial, ivory paper, wax seal.
// Chosen per event with the "buildathon" design. Sized in cqw of the A4 width, like the Studio1 design.

const pixel = localFont({ src: "../app/fonts/GeistPixel-Square.woff2", variable: "--font-pixel", display: "swap" });

const WAX_EDGE = Array.from({ length: 36 }, (_, i) => {
  const angle = (i / 36) * Math.PI * 2;
  const r = 46 + Math.sin(i * 2.3) * 1.8 + Math.cos(i * 5.1) * 1.4;
  return `${(50 + r * Math.cos(angle)).toFixed(2)} ${(50 + r * Math.sin(angle)).toFixed(2)}`;
}).join(" L ");
const SEAL_LOGO =
  "M0 35C0 16.6807 14.0744 1.64844 32 0.126953V141H51.0523C52.4308 137.344 54.7446 133.689 57.9938 130.033C61.1446 126.508 64.6892 123.44 68.6277 120.829C72.5662 118.349 76.3569 116.782 80 116.129V86.7544C75.4708 87.9292 71.3846 89.6919 67.7415 92.0415C64 94.5225 60.7508 97.46 57.9938 100.854C56.5345 102.72 55.2545 104.659 54.1539 106.671V0H125C144.33 0 160 15.6699 160 35V125C160 144.33 144.33 160 125 160H124V18H104.948C103.569 21.6816 101.255 25.3628 98.0062 29.0444C94.8554 32.5942 91.3108 35.6841 87.3723 38.314C83.4338 40.812 79.6431 42.3896 76 43.0474V72.6304C80.5292 71.4473 84.6154 69.6724 88.2585 67.3057C92 64.8076 95.2492 61.8491 98.0062 58.4307C99.4655 56.5513 100.745 54.5986 101.846 52.5723V160H35C15.67 160 0 144.33 0 125V35Z";
const WAX = "#f97316";

/** Wax colours: Studio1 orange for participants, the Top 30 and track winners, gold / silver / bronze for the winners. */
type WaxTone = "orange" | "gold" | "silver" | "bronze";
const WAX_TONES: Record<WaxTone, { body: [string, string, string]; press: [string, string]; ink: string; lip: string; spec: string; shade: string; light: string }> = {
  orange: { body: ["#ffa04c", "#fa8420", "#e2680e"], press: ["#f9841f", "#ec7314"], ink: "#5e1c06", lip: "#ffc394", spec: "#ffe6d2", shade: "#5a1a04", light: "#ffd0a8" },
  gold: { body: ["#f8dc86", "#e6b848", "#bf8a24"], press: ["#ecc257", "#d9a73a"], ink: "#553505", lip: "#fff1c4", spec: "#fff7dd", shade: "#5a3a04", light: "#fff0c0" },
  silver: { body: ["#f4f5f7", "#cdd0d6", "#9ea3ac"], press: ["#d8dbe0", "#c1c5cc"], ink: "#2c3139", lip: "#ffffff", spec: "#ffffff", shade: "#272b32", light: "#ffffff" },
  bronze: { body: ["#eaab78", "#c67d47", "#93532a"], press: ["#cd8853", "#b5703e"], ink: "#41200a", lip: "#f8cda6", spec: "#ffe3ca", shade: "#3e1a05", light: "#f5c49c" },
};

function WaxSeal({ id, text = "STUDIO1 CERTIFIED · BUILDATHON 2026 · ", tone = "orange" }: { id: string; text?: string; tone?: WaxTone }) {
  const t = WAX_TONES[tone];
  const fs = Math.min(6.1, (6.1 * 38) / text.length).toFixed(2);
  return (
    <svg className="bx-wax" viewBox="0 0 100 100" role="img" aria-label={text.replace(/ · $/, "").replace(/ · /g, ", ")}>
      <defs>
        <path id={`${id}-ring`} d="M50 50 m-29 0 a29 29 0 1 1 58 0 a29 29 0 1 1 -58 0" />
        {/* thick in the middle, thinner and deeper towards the poured edge */}
        <radialGradient id={`${id}-body`} cx="0.44" cy="0.4" r="0.62">
          <stop offset="0" stopColor={t.body[0]} />
          <stop offset="0.62" stopColor={t.body[1]} />
          <stop offset="1" stopColor={t.body[2]} />
        </radialGradient>
        <radialGradient id={`${id}-pressfill`} cx="0.46" cy="0.42" r="0.6">
          <stop offset="0" stopColor={t.press[0]} />
          <stop offset="1" stopColor={t.press[1]} />
        </radialGradient>
        <radialGradient id={`${id}-sheen`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {/* wax lit as a raised surface: diffuse shading for the rounded body, a specular sheen on the lit edge */}
        <filter id={`${id}-wax`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="height" />
          <feDiffuseLighting in="height" surfaceScale="4" diffuseConstant="1" lightingColor="#ffffff" result="diff">
            <feDistantLight azimuth="235" elevation="52" />
          </feDiffuseLighting>
          <feComponentTransfer in="diff" result="diffUp">
            <feFuncR type="linear" slope="0.95" intercept="0.32" />
            <feFuncG type="linear" slope="0.95" intercept="0.32" />
            <feFuncB type="linear" slope="0.95" intercept="0.32" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="diffUp" mode="multiply" result="shaded" />
          <feSpecularLighting in="height" surfaceScale="4" specularConstant="0.7" specularExponent="26" lightingColor={t.spec} result="spec">
            <feDistantLight azimuth="235" elevation="58" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
          <feComposite in="shaded" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="lit" />
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="5" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.1  0 0 0 0 0  0 0 0 0.08 -0.01" />
          <feComposite in2="SourceAlpha" operator="in" result="grain" />
          <feComposite in="lit" in2="SourceAlpha" operator="in" result="litIn" />
          <feMerge>
            <feMergeNode in="litIn" />
            <feMergeNode in="grain" />
          </feMerge>
        </filter>
        {/* the pressed centre: shadow along the inner top wall, light along the inner bottom */}
        <filter id={`${id}-press`} x="-10%" y="-10%" width="120%" height="120%">
          <feComponentTransfer in="SourceAlpha" result="inv">
            <feFuncA type="table" tableValues="1 0" />
          </feComponentTransfer>
          <feGaussianBlur in="inv" stdDeviation="1.5" result="invBlur" />
          <feOffset in="invBlur" dx="0.8" dy="1.6" result="dn" />
          <feFlood floodColor={t.shade} floodOpacity="0.7" />
          <feComposite in2="dn" operator="in" />
          <feComposite in2="SourceAlpha" operator="in" result="topShade" />
          <feOffset in="invBlur" dx="-0.6" dy="-1.2" result="up" />
          <feFlood floodColor={t.light} floodOpacity="0.55" />
          <feComposite in2="up" operator="in" />
          <feComposite in2="SourceAlpha" operator="in" result="lowLight" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="topShade" />
            <feMergeNode in="lowLight" />
          </feMerge>
        </filter>
        <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <path d={`M ${WAX_EDGE} Z`} fill={`url(#${id}-body)`} filter={`url(#${id}-wax)`} />
      <circle cx="50" cy="50" r="37" fill={`url(#${id}-pressfill)`} filter={`url(#${id}-press)`} />
      {/* pressed rings: dark groove with a light lip below */}
      <circle cx="50" cy="50" r="37" fill="none" stroke={t.ink} strokeOpacity="0.35" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="21" fill="none" stroke={t.ink} strokeOpacity="0.45" strokeWidth="1.1" />
      <circle cx="50" cy="50.7" r="21" fill="none" stroke={t.lip} strokeOpacity="0.45" strokeWidth="0.6" />
      {/* lettering and mark pressed in: light lip under each, dark ink on top */}
      <text className="bx-wax-word" fill={t.lip} fillOpacity="0.45" fontSize={fs} fontWeight="700" letterSpacing="0.3" transform="translate(0 0.45)">
        <textPath href={`#${id}-ring`} textLength="178" lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
      <text className="bx-wax-word" fill={t.ink} fillOpacity="0.82" fontSize={fs} fontWeight="700" letterSpacing="0.3">
        <textPath href={`#${id}-ring`} textLength="178" lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
      <g transform="translate(39.5 40.3) scale(0.13125)">
        <path d={SEAL_LOGO} fillRule="evenodd" fill={t.lip} fillOpacity="0.4" />
      </g>
      <g transform="translate(39.5 39.5) scale(0.13125)">
        <path d={SEAL_LOGO} fillRule="evenodd" fill={t.ink} fillOpacity="0.7" />
      </g>
      {/* soft sheen where the light catches the wax */}
      <ellipse cx="33" cy="26" rx="13" ry="6" fill={`url(#${id}-sheen)`} transform="rotate(-32 33 26)" filter={`url(#${id}-soft)`} />
    </svg>
  );
}


type Copy = { sub: string; lead: string; desc: [string, string]; seal: string; tone: WaxTone; star?: boolean };

// 1st / 2nd / 3rd from the award text ("1st Place", "Second", "Runner-up 2"), else from the role.
function place(cert: CertificateRecord): 1 | 2 | 3 | null {
  const a = (cert.award ?? "").toLowerCase();
  if (/\b(1st|first|winner)\b|\b1\b/.test(a)) return 1;
  if (/\b(2nd|second)\b|\b2\b/.test(a)) return 2;
  if (/\b(3rd|third)\b|\b3\b/.test(a)) return 3;
  if (cert.role === "winner") return 1;
  if (cert.role === "runner_up") return 2;
  return null;
}

const ORD = { 1: "1st", 2: "2nd", 3: "3rd" } as const;
const TONE = { 1: "gold", 2: "silver", 3: "bronze" } as const;

function copyFor(cert: CertificateRecord, event: string): Copy {
  const tag = event.toUpperCase();
  if (cert.role === "participant")
    return {
      sub: "Of Participation",
      lead: "For successfully participating in:",
      desc: ["Your active participation and enthusiasm", "contributed to the success of this event."],
      seal: `STUDIO1 CERTIFIED · ${tag} · `,
      tone: "orange",
    };
  if (cert.role === "finalist")
    return {
      sub: "Of Achievement",
      lead: "For finishing in the Top 30 at:",
      desc: ["Your project stood out among all submissions", "and earned you a place in the Top 30."],
      seal: `STUDIO1 CERTIFIED · TOP 30 · ${tag} · `,
      tone: "orange",
    };
  if (cert.role === "track_winner") {
    const track = trackName(cert.award ?? "");
    return {
      sub: "Of Excellence",
      lead: track ? `For winning the ${track} track at:` : "For winning a track at:",
      desc: ["Your project was judged the best", "in its track at this event."],
      seal: `STUDIO1 CERTIFIED · TRACK WINNER · ${tag} · `,
      tone: "orange",
      star: true,
    };
  }
  if (cert.role === "winner" || cert.role === "runner_up") {
    const p = place(cert) ?? 1;
    return {
      sub: "Of Excellence",
      lead: `For winning ${ORD[p]} place at:`,
      desc:
        p === 1
          ? ["Your exceptional project was judged the best", "of all submissions at this event."]
          : ["Your exceptional project was judged among", "the very best submissions at this event."],
      seal: `STUDIO1 CERTIFIED · ${ORD[p].toUpperCase()} PLACE · ${tag} · `,
      tone: TONE[p],
      star: true,
    };
  }
  const label = ROLE_LABELS[cert.role];
  return {
    sub: "Of Appreciation",
    lead: `For contributing as ${/^[AEIOU]/.test(label) ? "an" : "a"} ${label} at:`,
    desc: ["Your time and expertise helped every team", "build, ship and present their best work."],
    seal: `STUDIO1 CERTIFIED · ${label.toUpperCase()} · ${tag} · `,
    tone: "orange",
  };
}

const WORD: [string, boolean][] = [
  ["B", false], ["u", false], ["i", false], ["l", true], ["d", false],
  ["a", false], ["t", false], ["h", true], ["o", false], ["n", false],
];

// "Buildathon 2026" -> "Buildathon" + "2026"; any other name is printed as it is.
function splitName(name: string) {
  // "by Studio1" already sits under the wordmark, so a leading "Studio1" is dropped from it.
  const bare = name.replace(/^studio\s*1\s+/i, "");
  const m = bare.match(/^(.*?)\s*(\d{4})$/);
  return m ? { title: m[1], year: m[2] } : { title: bare, year: "" };
}

function eventWindow(startsOn: string, endsOn: string) {
  const fmt = (iso: string, withMonth: boolean) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", ...(withMonth ? { month: "long", year: "numeric" } : {}), timeZone: "UTC" }).format(d);
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || endsOn === startsOn) return fmt(startsOn, true);
  return startsOn.slice(0, 7) === endsOn.slice(0, 7) ? `${fmt(startsOn, false)}–${fmt(endsOn, true)}` : `${fmt(startsOn, true)} – ${fmt(endsOn, true)}`;
}

export function BuildathonCertificate({ cert, qrSvg }: { cert: CertificateRecord; qrSvg: string }) {
  const { event } = cert;
  const k = copyFor(cert, event.name);
  const { title, year } = splitName(event.name);
  const when = eventWindow(event.startsOn, event.endsOn);
  const isBuildathon = /^buildathon$/i.test(title);
  return (
    <article className={`cert bx ${pixel.variable}`} id="certificate" aria-label={`Studio1 certificate for ${cert.name}`}>
      <div className="bx-panel">
        <img src="/buildathon/contour.svg" alt="" className="bx-contour" />
        <img src="/buildathon/memorial.png" alt="Victoria Memorial, Kolkata" className="bx-memorial" />
        <div className="bx-mark">
          <span className={`bx-word${isBuildathon ? "" : " is-text"}`} aria-label={title}>
            {isBuildathon
              ? WORD.map(([ch, px], i) => (
                  <span key={i} aria-hidden className={px ? "bx-px" : undefined} style={{ "--n": i } as CSSProperties}>
                    {ch}
                  </span>
                ))
              : title}
          </span>
          <span className="bx-by">
            by <img src="/buildathon/studio1-logo.svg" alt="Studio1" />
          </span>
        </div>
      </div>

      <div className="bx-paper">
        <div className="bx-top">
          {year ? (
            <span className="bx-edition">
              <b>{year}</b>
              <em aria-label="Edition">{"EDITION".split("").map((ch, i) => <span key={i} aria-hidden>{ch}</span>)}</em>
            </span>
          ) : null}
        </div>

        <div className="bx-block">
          <h2 className="bx-title">Certificate</h2>
          <p className="bx-sub">
            {k.sub}
            {k.star ? <i aria-hidden>✦</i> : null}
          </p>
        </div>

        <div className="bx-recipient">
          <p className="bx-body">This certificate is proudly presented to</p>
          <p className="bx-name" style={{ fontSize: `${nameSize(cert.name, 6, 53.4).toFixed(2)}cqw` }}>{cert.name}</p>
        </div>

        <div className="bx-bottom">
          <div className="bx-details">
            <p className="bx-body">{k.lead}</p>
            <p className="bx-event">{event.name}</p>
            <p className="bx-body bx-desc">Organised by Studio1{when ? `, ${when}` : ""}.</p>
            <p className="bx-body bx-desc">
              {k.desc[0]}
              <br />
              {k.desc[1]}
            </p>
            <p className="bx-body bx-date">
              Date of issue: <strong>{formatIssued(cert.issuedAt)}</strong>
            </p>
          </div>
          <aside className="bx-verify">
            <WaxSeal id={`bx-wax-${cert.id}`} text={k.seal} tone={k.tone} />
            <div
              className="bx-qr"
              role="img"
              aria-label="QR code linking to this certificate's verification page"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          </aside>
        </div>
      </div>
    </article>
  );
}
