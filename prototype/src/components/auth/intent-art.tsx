"use client";
/** Small isometric scenes for the four sign-up choices. Original SVG, green palette, same style as WelcomeArt. */
import type { Intent } from "./intent";

type Pt = [number, number];
const C = 0.866;
const mk = (x0: number, y0: number) => (i: number, j: number, k: number): Pt => [x0 + (i - j) * C, y0 + (i + j) * 0.5 - k];
const pts = (...p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function Box({ P, i, j, k = 0, w, d, h, top, left, right }: { P: ReturnType<typeof mk>; i: number; j: number; k?: number; w: number; d: number; h: number; top: string; left: string; right: string }) {
  return (
    <g>
      <polygon points={pts(P(i, j + d, k), P(i + w, j + d, k), P(i + w, j + d, k + h), P(i, j + d, k + h))} fill={left} />
      <polygon points={pts(P(i + w, j, k), P(i + w, j + d, k), P(i + w, j + d, k + h), P(i + w, j, k + h))} fill={right} />
      <polygon points={pts(P(i, j, k + h), P(i + w, j, k + h), P(i + w, j + d, k + h), P(i, j + d, k + h))} fill={top} />
    </g>
  );
}

const G = { d: "#0c4b3f", m: "#1d7a65", l: "#3fd1a1", lime: "#c8f169", pale: "#e6f5ee", white: "#ffffff", shade: "#cfe8dd", shade2: "#b8ddcd" };

function Base({ P }: { P: ReturnType<typeof mk> }) {
  return <Box P={P} i={0} j={0} k={-5} w={60} d={60} h={5} top="#f7fcfa" left={G.shade} right={G.shade2} />;
}

function Learn() {
  const P = mk(80, 32);
  return (
    <g>
      <Base P={P} />
      {/* stacked books */}
      <Box P={P} i={10} j={14} w={36} d={26} h={7} top={G.pale} left={G.m} right={G.d} />
      <Box P={P} i={13} j={16} k={7} w={30} d={22} h={6} top="#ffffff" left={G.l} right="#2bb586" />
      {/* cap board */}
      <Box P={P} i={20} j={21} k={13} w={14} d={12} h={5} top={G.d} left="#173b33" right="#10302a" />
      <polygon points={pts(P(12, 13, 19), P(42, 13, 19), P(42, 41, 19), P(12, 41, 19))} fill="#10302a" />
      <polygon points={pts(P(12, 13, 20.5), P(42, 13, 20.5), P(42, 41, 20.5), P(12, 41, 20.5))} fill={G.d} />
      {(() => { const [x, y] = P(27, 27, 21); const [tx, ty] = P(42, 30, 20); return (<g><circle cx={x} cy={y} r="2" fill={G.lime} /><path d={`M${x} ${y} L${tx} ${ty} L${tx} ${ty + 10}`} fill="none" stroke={G.lime} strokeWidth="1.6" /><circle cx={tx} cy={ty + 11} r="2.2" fill={G.lime} /></g>); })()}
      {/* idea bulb */}
      <g className="ia-float">
        <circle cx="128" cy="24" r="11" fill={G.lime} opacity="0.35" />
        <circle cx="128" cy="24" r="7" fill={G.lime} />
        <rect x="125" y="31" width="6" height="4" rx="1" fill={G.d} />
        <path d="M125.5 24 l2.5 -3 l2.5 3" fill="none" stroke={G.d} strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Sell() {
  const P = mk(80, 32);
  return (
    <g>
      <Base P={P} />
      <Box P={P} i={8} j={14} w={30} d={36} h={30} top={G.pale} left="#dcefe6" right="#fbfaf5" />
      <polygon points={pts(P(38, 20, 4), P(38, 44, 4), P(38, 44, 18), P(38, 20, 18))} fill="#10302a" />
      {[0, 1, 2].map((n) => <polygon key={n} points={pts(P(38.3, 23 + n * 7, 7), P(38.3, 28 + n * 7, 7), P(38.3, 28 + n * 7, 7 + [6, 9, 5][n]), P(38.3, 23 + n * 7, 7 + [6, 9, 5][n]))} fill={[G.l, G.lime, "#7fd6b5"][n]} />)}
      {Array.from({ length: 6 }, (_, n) => <polygon key={n} points={pts(P(38, 15 + n * 6, 24), P(38, 21 + n * 6, 24), P(46, 21 + n * 6, 19), P(46, 15 + n * 6, 19))} fill={n % 2 ? "#ffffff" : G.m} />)}
      <polygon points={pts(P(38, 20, 26), P(38, 44, 26), P(38, 44, 30), P(38, 20, 30))} fill={G.lime} />
      {/* parcel */}
      <Box P={P} i={44} j={40} w={10} d={10} h={8} top="#e9d3a8" left="#c9a36a" right="#b48d55" />
      <g className="ia-float">
        <path d="M112 14 h22 a3 3 0 0 1 3 3 v12 a3 3 0 0 1 -3 3 h-22 l-7 -9 z" fill={G.d} />
        <circle cx="111" cy="23" r="2" fill="#ffffff" />
        <text x="124" y="27" textAnchor="middle" fontSize="10" fontWeight="700" fill={G.lime}>৳</text>
      </g>
    </g>
  );
}

function Buy() {
  const P = mk(80, 32);
  const [hx, hy] = P(24, 32, 30);
  return (
    <g>
      <Base P={P} />
      {/* shopping bag */}
      <Box P={P} i={14} j={24} w={22} d={14} h={28} top={G.d} left={G.m} right={G.d} />
      <path d={`M${hx - 8} ${hy + 2} q0 -14 8 -14 q8 0 8 14`} fill="none" stroke="#10302a" strokeWidth="2" />
      <polygon points={pts(P(16, 38, 12), P(32, 38, 12), P(32, 38, 18), P(16, 38, 18))} fill={G.lime} />
      {/* RFQ clipboard */}
      <g className="ia-float">
        <rect x="104" y="10" width="30" height="38" rx="4" fill="#ffffff" stroke={G.shade} />
        <rect x="113" y="7" width="12" height="6" rx="2" fill={G.d} />
        {[20, 28, 36].map((y, n) => (
          <g key={y}>
            <rect x="109" y={y - 3} width="6" height="6" rx="1.5" fill={n < 2 ? G.m : G.pale} />
            {n < 2 && <path d={`M110.3 ${y} l1.5 1.5 l2.6 -2.8`} fill="none" stroke="#fff" strokeWidth="1.1" />}
            <rect x="118" y={y - 1.5} width={n === 2 ? 9 : 12} height="3" rx="1.5" fill={n < 2 ? "#9cc9b8" : G.shade} />
          </g>
        ))}
      </g>
      {/* coins */}
      {(() => { const [x, y] = P(46, 40, 0); return [0, 1, 2].map((c) => (<g key={c} transform={`translate(0 ${-c * 3.5})`}><ellipse cx={x} cy={y + 1.5} rx="7" ry="3.5" fill="#c99a2e" /><rect x={x - 7} y={y - 1.5} width="14" height="3" fill="#c99a2e" /><ellipse cx={x} cy={y - 1.5} rx="7" ry="3.5" fill="#f0c65a" /></g>)); })()}
    </g>
  );
}

function Institution() {
  const P = mk(80, 32);
  return (
    <g>
      <Base P={P} />
      <Box P={P} i={10} j={10} w={40} d={30} h={4} top="#ffffff" left={G.shade} right={G.shade2} />
      <Box P={P} i={13} j={13} k={4} w={34} d={24} h={18} top={G.pale} left="#eef7f2" right="#dcefe6" />
      {/* columns on the +j face */}
      {[16, 23, 30, 37].map((i) => <polygon key={i} points={pts(P(i, 37.2, 4), P(i + 3, 37.2, 4), P(i + 3, 37.2, 21), P(i, 37.2, 21))} fill={G.m} opacity="0.85" />)}
      {/* roof */}
      <polygon points={pts(P(11, 11, 22), P(49, 11, 22), P(49, 39, 22), P(11, 39, 22))} fill={G.d} />
      <polygon points={pts(P(11, 39, 22), P(49, 39, 22), P(49, 25, 32), P(11, 25, 32))} fill={G.m} />
      <polygon points={pts(P(49, 11, 22), P(49, 39, 22), P(49, 25, 32))} fill={G.d} />
      {(() => { const [x, y] = P(30, 39, 26); return <circle cx={x} cy={y} r="2.6" fill={G.lime} />; })()}
      {/* cohort */}
      {[[46, 46], [52, 40], [40, 50]].map(([i, j], n) => { const [x, y] = P(i, j, 0); return (<g key={n}><ellipse cx={x} cy={y} rx="4" ry="1.8" fill={G.d} opacity="0.15" /><rect x={x - 3} y={y - 9} width="6" height="9" rx="3" fill={[G.m, G.d, "#2bb586"][n]} /><circle cx={x} cy={y - 11.5} r="2.6" fill="#c98d63" /></g>); })}
      <g className="ia-float">
        <rect x="106" y="10" width="32" height="24" rx="4" fill="#ffffff" stroke={G.shade} />
        <rect x="111" y="15" width="16" height="3" rx="1.5" fill={G.d} />
        <rect x="111" y="21" width="22" height="2.5" rx="1.25" fill={G.shade} />
        <circle cx="131" cy="31" r="5" fill={G.lime} />
        <path d="M128.5 35 l-1.5 6 l4 -2 l4 2 l-1.5 -6" fill={G.m} />
      </g>
    </g>
  );
}

export function IntentArt({ intent, className }: { intent: Intent; className?: string }) {
  return (
    <svg viewBox="18 0 124 98" className={className} aria-hidden>
      {intent === "learn" ? <Learn /> : intent === "sell" ? <Sell /> : intent === "buy" ? <Buy /> : <Institution />}
    </svg>
  );
}
