"use client";
/**
 * Original isometric scene for the sign-in pages: an entrepreneur between a small shop,
 * a laptop desk and a rising bar chart (Learn → Earn → Grow). Pure SVG, no external art.
 */
const X0 = 260;
const Y0 = 150;
const C = 0.866;
type Pt = [number, number];
const P = (i: number, j: number, k: number): Pt => [X0 + (i - j) * C, Y0 + (i + j) * 0.5 - k];
const pts = (...p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Iso box: top, front-left (+j) and front-right (+i) faces. */
function Box({ i, j, k = 0, w, d, h, top, left, right, stroke }: { i: number; j: number; k?: number; w: number; d: number; h: number; top: string; left: string; right: string; stroke?: string }) {
  const s = stroke ? { stroke, strokeWidth: 0.6, strokeLinejoin: "round" as const } : {};
  return (
    <g>
      <polygon points={pts(P(i, j + d, k), P(i + w, j + d, k), P(i + w, j + d, k + h), P(i, j + d, k + h))} fill={left} {...s} />
      <polygon points={pts(P(i + w, j, k), P(i + w, j + d, k), P(i + w, j + d, k + h), P(i + w, j, k + h))} fill={right} {...s} />
      <polygon points={pts(P(i, j, k + h), P(i + w, j, k + h), P(i + w, j + d, k + h), P(i, j + d, k + h))} fill={top} {...s} />
    </g>
  );
}

/** Quad lying on the +i face plane (i fixed). */
const faceI = (i: number, j1: number, j2: number, k1: number, k2: number) => pts(P(i, j1, k1), P(i, j2, k1), P(i, j2, k2), P(i, j1, k2));
/** Quad lying on the +j face plane (j fixed). */
const faceJ = (j: number, i1: number, i2: number, k1: number, k2: number) => pts(P(i1, j, k1), P(i2, j, k1), P(i2, j, k2), P(i1, j, k2));

function Coins({ i, j, n }: { i: number; j: number; n: number }) {
  const [x, y] = P(i, j, 0);
  return (
    <g>
      {Array.from({ length: n }, (_, c) => (
        <g key={c} transform={`translate(0 ${-c * 5})`}>
          <ellipse cx={x} cy={y + 2} rx={11} ry={5.5} fill="#c99a2e" />
          <rect x={x - 11} y={y - 2} width={22} height={4} fill="#c99a2e" />
          <ellipse cx={x} cy={y - 2} rx={11} ry={5.5} fill="#f0c65a" />
        </g>
      ))}
      <text x={x} y={y - n * 5 + 4.5} textAnchor="middle" fontSize="8" fontWeight="700" fill="#8a6514">৳</text>
    </g>
  );
}

export function WelcomeArt({ className }: { className?: string }) {
  const bars = [
    { i: 128, h: 26 },
    { i: 152, h: 46 },
    { i: 176, h: 70 },
    { i: 200, h: 100 },
  ];
  const tops = bars.map((b) => P(b.i + 8, 36, b.h + 18));
  const [px, py] = P(108, 76, 0);
  return (
    <svg viewBox="0 0 520 440" className={className} role="img" aria-label="An entrepreneur with a shop, a laptop and a rising sales chart">
      <defs>
        <radialGradient id="wa-glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#bdebd8" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#d6f2e6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wa-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3fd1a1" />
          <stop offset="100%" stopColor="#1d7a65" />
        </linearGradient>
        <linearGradient id="wa-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10302a" />
          <stop offset="100%" stopColor="#1f4a40" />
        </linearGradient>
      </defs>

      <ellipse cx="260" cy="250" rx="250" ry="190" fill="url(#wa-glow)" />

      {/* platform */}
      <Box i={0} j={0} k={-14} w={230} d={230} h={14} top="#f4fbf8" left="#c9e8db" right="#acd9c6" />
      <polygon points={pts(P(8, 8, 0.5), P(222, 8, 0.5), P(222, 222, 0.5), P(8, 222, 0.5))} fill="none" stroke="#d3ece1" strokeWidth="1" strokeDasharray="3 5" />

      {/* shop (back left), front faces +i */}
      <Box i={12} j={100} w={58} d={96} h={84} top="#e7f1ec" left="#d9e9e1" right="#fbf8f1" stroke="#c4dcd0" />
      <polygon points={faceI(70, 114, 182, 14, 52)} fill="#10302a" />
      <polygon points={faceI(70, 114, 182, 14, 20)} fill="#8a6a4a" />
      {/* goods on the shelf */}
      {[120, 134, 148, 162].map((jj, n) => (
        <polygon key={jj} points={faceI(70.5, jj, jj + 10, 24, 24 + [14, 10, 16, 12][n])} fill={["#3fd1a1", "#f0c65a", "#e07a5f", "#c8f169"][n]} />
      ))}
      {/* striped awning */}
      {Array.from({ length: 8 }, (_, n) => {
        const j1 = 104 + n * 11.5;
        const j2 = j1 + 11.5;
        return <polygon key={n} points={pts(P(70, j1, 66), P(70, j2, 66), P(90, j2, 54), P(90, j1, 54))} fill={n % 2 ? "#ffffff" : "#1d7a65"} stroke="#0f5c4d" strokeWidth="0.4" />;
      })}
      {/* sign */}
      <polygon points={faceI(70, 122, 174, 70, 80)} fill="#c8f169" />
      <polygon points={faceI(70.2, 128, 168, 74, 76)} fill="#10302a" opacity="0.7" />

      {/* plant */}
      <Box i={22} j={200} w={18} d={18} h={18} top="#9b5a3c" left="#c9744f" right="#b0603f" />
      {(() => {
        const [x, y] = P(31, 209, 18);
        return (
          <g>
            <ellipse cx={x - 8} cy={y - 14} rx="7" ry="15" fill="#1d7a65" transform={`rotate(-24 ${x - 8} ${y - 14})`} />
            <ellipse cx={x + 8} cy={y - 16} rx="7" ry="16" fill="#3f9580" transform={`rotate(22 ${x + 8} ${y - 16})`} />
            <ellipse cx={x} cy={y - 24} rx="6.5" ry="17" fill="#3fd1a1" />
          </g>
        );
      })()}

      {/* rising bars (back right) */}
      {bars.map((b) => (
        <Box key={b.i} i={b.i} j={24} w={16} d={16} h={b.h} top="#c8f169" left="url(#wa-bar)" right="#0f5c4d" />
      ))}
      <g className="wa-draw">
        <polyline points={pts(...tops)} fill="none" stroke="#10302a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0" />
        {(() => {
          const [ax, ay] = tops[tops.length - 1];
          return <polygon points={`${ax + 12},${ay - 9} ${ax - 2},${ay - 5} ${ax + 5},${ay + 6}`} fill="#10302a" />;
        })()}
        {tops.slice(0, -1).map(([x, y], n) => <circle key={n} cx={x} cy={y} r="3.2" fill="#ffffff" stroke="#10302a" strokeWidth="2" />)}
      </g>

      {/* desk + laptop (front centre), screen faces +j */}
      <Box i={132} j={150} w={58} d={34} h={30} top="#ffffff" left="#dbece4" right="#c3dfd2" stroke="#c4dcd0" />
      <Box i={142} j={160} w={32} d={18} h={2} top="#cfd8d4" left="#aab8b2" right="#b9c6c0" />
      <polygon points={faceJ(160, 142, 174, 32, 56)} fill="#8a9a94" />
      <polygon points={faceJ(160.4, 144, 172, 34, 54)} fill="url(#wa-screen)" />
      <polyline points={pts(P(146, 160.6, 38), P(152, 160.6, 43), P(158, 160.6, 41), P(164, 160.6, 48), P(170, 160.6, 51))} fill="none" stroke="#3fd1a1" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <Coins i={206} j={150} n={4} />
      <Coins i={216} j={128} n={2} />

      {/* entrepreneur */}
      <ellipse cx={px} cy={py + 2} rx="22" ry="8" fill="#0f5c4d" opacity="0.14" />
      <g>
        <path d={`M${px - 9} ${py - 50} L${px - 10} ${py - 2} L${px - 3} ${py - 2} L${px - 1} ${py - 44} Z`} fill="#173b33" />
        <path d={`M${px + 1} ${py - 44} L${px + 4} ${py} L${px + 11} ${py - 1} L${px + 9} ${py - 50} Z`} fill="#1f4a40" />
        <ellipse cx={px - 7} cy={py - 1} rx="6" ry="3" fill="#10302a" />
        <ellipse cx={px + 8} cy={py} rx="6" ry="3" fill="#10302a" />
        {/* kurta */}
        <path d={`M${px - 14} ${py - 88} Q${px} ${py - 96} ${px + 14} ${py - 88} L${px + 16} ${py - 40} Q${px} ${py - 34} ${px - 16} ${py - 40} Z`} fill="#1d7a65" />
        <path d={`M${px} ${py - 92} L${px} ${py - 66}`} stroke="#0f5c4d" strokeWidth="1.4" />
        {/* left arm holding tablet */}
        <path d={`M${px - 13} ${py - 84} Q${px - 22} ${py - 64} ${px - 14} ${py - 54}`} fill="none" stroke="#1d7a65" strokeWidth="8" strokeLinecap="round" />
        <rect x={px - 26} y={py - 66} width="16" height="22" rx="3" fill="#ffffff" stroke="#10302a" strokeWidth="1.5" transform={`rotate(-12 ${px - 18} ${py - 55})`} />
        <rect x={px - 23} y={py - 60} width="10" height="3" rx="1" fill="#3fd1a1" transform={`rotate(-12 ${px - 18} ${py - 55})`} />
        {/* right arm pointing at chart */}
        <path d={`M${px + 12} ${py - 84} Q${px + 26} ${py - 92} ${px + 38} ${py - 104}`} fill="none" stroke="#1d7a65" strokeWidth="8" strokeLinecap="round" />
        <circle cx={px + 40} cy={py - 106} r="4" fill="#c98d63" />
        {/* head */}
        <rect x={px - 4} y={py - 100} width="8" height="8" fill="#b77b52" />
        <circle cx={px} cy={py - 108} r="11" fill="#c98d63" />
        <path d={`M${px - 11} ${py - 109} Q${px - 10} ${py - 123} ${px + 2} ${py - 121} Q${px + 12} ${py - 120} ${px + 11} ${py - 108} Q${px + 4} ${py - 115} ${px - 11} ${py - 109} Z`} fill="#1b1b1b" />
      </g>

      {/* floating chips */}
      <g className="wa-float">
        <rect x="372" y="44" width="112" height="44" rx="14" fill="#ffffff" stroke="#d3ece1" />
        <circle cx="394" cy="66" r="11" fill="#e8f7f0" />
        <path d="M389 66 l4 4 l7 -8" fill="none" stroke="#1d7a65" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="412" y="57" width="58" height="7" rx="3.5" fill="#10302a" opacity="0.85" />
        <rect x="412" y="70" width="38" height="6" rx="3" fill="#c8f169" />
      </g>
      <g className="wa-float wa-float-2">
        <rect x="34" y="70" width="98" height="40" rx="14" fill="#ffffff" stroke="#d3ece1" />
        <rect x="46" y="82" width="16" height="16" rx="5" fill="#1d7a65" />
        <path d="M50 92 l3 -4 l3 2 l3 -5" fill="none" stroke="#c8f169" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="70" y="83" width="48" height="6" rx="3" fill="#10302a" opacity="0.8" />
        <rect x="70" y="93" width="30" height="5" rx="2.5" fill="#aad6c8" />
      </g>
    </svg>
  );
}
