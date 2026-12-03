// The decorative column on the left of the certificate: two-tone geometric tiles in
// Studio1 oranges.
const COLS = 2;
const ROWS = 14;
const S = 100;

type Kind = "quarter" | "circle" | "half" | "leaf" | "ring" | "split";
type Tile = [Kind, number, number, number]; // shape, background, fill, quarter turns

const BACKS = ["url(#st-bg1)", "url(#st-bg2)", "url(#st-bg3)", "url(#st-bg4)"];
const FILLS = ["url(#st-f1)", "url(#st-f2)", "url(#st-f3)", "url(#st-f4)"];

// Eight rows (two tiles per row), repeated down the strip.
const MOTIF: Tile[] = [
  ["quarter", 0, 0, 0], ["circle", 1, 2, 0],
  ["ring", 3, 0, 0], ["leaf", 0, 1, 1],
  ["circle", 2, 3, 0], ["quarter", 1, 0, 2],
  ["split", 0, 1, 0], ["ring", 3, 0, 0],
  ["half", 1, 3, 2], ["circle", 0, 1, 0],
  ["leaf", 2, 0, 0], ["quarter", 0, 2, 3],
  ["ring", 3, 0, 0], ["half", 1, 1, 0],
  ["circle", 0, 0, 0], ["split", 2, 3, 1],
];

function shape(kind: Kind, x: number, y: number, fill: string, turn: number) {
  const cx = x + S / 2;
  const cy = y + S / 2;
  const rot = `rotate(${turn * 90} ${cx} ${cy})`;
  switch (kind) {
    case "circle":
      return <circle cx={cx} cy={cy} r={S / 2 - 6} fill={fill} />;
    case "quarter":
      return <path d={`M${x} ${y}H${x + S}A${S} ${S} 0 0 1 ${x} ${y + S}Z`} fill={fill} transform={rot} />;
    case "half":
      return <path d={`M${x} ${y + S}A${S / 2} ${S / 2} 0 0 1 ${x + S} ${y + S}Z`} fill={fill} transform={rot} />;
    case "leaf":
      return (
        <path
          d={`M${x} ${y + S}V${y + S / 2}A${S / 2} ${S / 2} 0 0 1 ${x + S / 2} ${y}H${x + S}V${y + S / 2}A${S / 2} ${S / 2} 0 0 1 ${x + S / 2} ${y + S}Z`}
          fill={fill}
          transform={rot}
        />
      );
    case "split":
      return (
        <g transform={rot}>
          <path d={`M${x} ${y}H${x + S / 2}V${y + S}H${x}Z`} fill={fill} />
          <circle cx={x + S / 2} cy={cy} r={S / 4} fill="#ffffff" opacity="0.85" />
        </g>
      );
    case "ring":
      return <circle cx={cx} cy={cy} r={S / 2 - 18} fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth={14} />;
  }
}

export function CertStrip() {
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const [kind, back, fill, turn] = MOTIF[i % MOTIF.length];
      const x = c * S;
      const y = r * S;
      cells.push(
        <g key={i}>
          <rect x={x} y={y} width={S} height={S} fill={BACKS[back]} />
          {shape(kind, x, y, FILLS[fill], turn)}
        </g>,
      );
    }
  }

  return (
    <svg className="cert-strip" viewBox={`0 0 ${COLS * S} ${ROWS * S}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id="st-bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff7ed" />
          <stop offset="1" stopColor="#ffedd5" />
        </linearGradient>
        <linearGradient id="st-bg2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffedd5" />
          <stop offset="1" stopColor="#fed7aa" />
        </linearGradient>
        <linearGradient id="st-bg3" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#fde4d8" />
          <stop offset="1" stopColor="#fff1ea" />
        </linearGradient>
        <linearGradient id="st-bg4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="st-f1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fdba74" />
          <stop offset="1" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id="st-f2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f97316" />
          <stop offset="1" stopColor="#e5402b" />
        </linearGradient>
        <linearGradient id="st-f3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fed7aa" />
          <stop offset="1" stopColor="#fb923c" />
        </linearGradient>
        <linearGradient id="st-f4" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#f6a58f" />
          <stop offset="1" stopColor="#ef6a4a" />
        </linearGradient>
      </defs>
      {cells}
    </svg>
  );
}
