"use client";
/** 3D-style (clay render look) scenes for the four sign-up choices. Original SVG, green palette. */
import { useId } from "react";
import type { Intent } from "./intent";

function Defs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4fdcab" /><stop offset="1" stopColor="#1d7a65" /></linearGradient>
      <linearGradient id={`${p}gh`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2a9c7e" /><stop offset=".45" stopColor="#5fe0b4" /><stop offset="1" stopColor="#177060" /></linearGradient>
      <linearGradient id={`${p}d`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f7a64" /><stop offset="1" stopColor="#0a3b32" /></linearGradient>
      <linearGradient id={`${p}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecffb5" /><stop offset="1" stopColor="#a6d63f" /></linearGradient>
      <linearGradient id={`${p}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#dcebe4" /></linearGradient>
      <linearGradient id={`${p}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4e2d5" /><stop offset="1" stopColor="#97c9b4" /></linearGradient>
      <linearGradient id={`${p}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#d9a12b" /></linearGradient>
      <radialGradient id={`${p}b`} cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#f6ffd6" /><stop offset=".5" stopColor="#c8f169" /><stop offset="1" stopColor="#7fae25" /></radialGradient>
      <filter id={`${p}f`} x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3" /></filter>
      <filter id={`${p}e`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0c4b3f" floodOpacity=".22" /></filter>
    </defs>
  );
}
const u = (p: string, k: string) => `url(#${p}${k})`;
const Shadow = ({ p, rx = 46 }: { p: string; rx?: number }) => <ellipse cx="80" cy="91" rx={rx} ry="6" fill="#0c4b3f" opacity=".28" filter={u(p, "f")} />;
const Gloss = ({ d }: { d: string }) => <path d={d} fill="#ffffff" opacity=".32" />;

function Coins({ p, x, y, n }: { p: string; x: number; y: number; n: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, c) => (
        <g key={c} transform={`translate(0 ${-c * 4.5})`}>
          <path d={`M${x - 10} ${y} v4 a10 4.5 0 0 0 20 0 v-4`} fill="#c08a1e" />
          <ellipse cx={x} cy={y} rx="10" ry="4.5" fill={u(p, "o")} />
        </g>
      ))}
      <text x={x} y={y - (n - 1) * 4.5 + 2.6} textAnchor="middle" fontSize="7" fontWeight="800" fill="#9a6b10">৳</text>
    </g>
  );
}

function Learn({ p }: { p: string }) {
  return (
    <g>
      <Shadow p={p} />
      {/* bottom book */}
      <rect x="34" y="70" width="92" height="16" rx="5" fill={u(p, "d")} />
      <rect x="40" y="73" width="80" height="6" rx="2" fill={u(p, "c")} />
      <rect x="34" y="64" width="92" height="10" rx="5" fill={u(p, "g")} />
      <Gloss d="M40 66 h40 a2 2 0 0 1 0 4 h-40 a2 2 0 0 1 0 -4z" />
      {/* top book */}
      <rect x="44" y="56" width="74" height="13" rx="5" fill="#6f9e1f" />
      <rect x="50" y="59" width="62" height="5" rx="2" fill={u(p, "c")} />
      <rect x="44" y="51" width="74" height="9" rx="4.5" fill={u(p, "l")} />
      {/* cap */}
      <path d="M58 38 v13 q22 11 44 0 v-13z" fill={u(p, "d")} />
      <path d="M80 18 L126 31 L80 44 L34 31Z" fill="#0a3b32" transform="translate(0 4)" />
      <path d="M80 18 L126 31 L80 44 L34 31Z" fill={u(p, "g")} />
      <path d="M80 20 L110 28.5 L80 26 L46 30Z" fill="#ffffff" opacity=".35" />
      <path d="M80 31 L114 35 L114 52" fill="none" stroke="#a6d63f" strokeWidth="2" strokeLinecap="round" />
      <rect x="110.5" y="50" width="7" height="10" rx="3" fill={u(p, "l")} />
      <circle cx="80" cy="31" r="4" fill={u(p, "b")} />
      {/* idea orb */}
      <g className="ia-float">
        <circle cx="137" cy="20" r="13" fill="#c8f169" opacity=".25" />
        <circle cx="137" cy="20" r="8" fill={u(p, "b")} />
        <ellipse cx="134" cy="16.5" rx="3" ry="2" fill="#fff" opacity=".8" />
      </g>
    </g>
  );
}

function Sell({ p }: { p: string }) {
  const stripes = Array.from({ length: 6 }, (_, n) => 38 + n * 13.5);
  return (
    <g>
      <Shadow p={p} />
      {/* body */}
      <path d="M118 40 L132 32 V80 L118 88Z" fill={u(p, "s")} />
      <rect x="40" y="38" width="80" height="50" rx="4" fill={u(p, "c")} />
      {/* sign */}
      <g filter={u(p, "e")}>
        <rect x="54" y="12" width="52" height="16" rx="6" fill={u(p, "l")} />
        <rect x="62" y="18" width="26" height="4" rx="2" fill="#0c4b3f" opacity=".75" />
        <circle cx="96" cy="20" r="3" fill="#0c4b3f" opacity=".75" />
      </g>
      {/* window with goods */}
      <rect x="48" y="58" width="38" height="24" rx="4" fill={u(p, "d")} />
      <rect x="53" y="68" width="8" height="12" rx="2" fill={u(p, "g")} />
      <rect x="63" y="72" width="9" height="8" rx="2" fill={u(p, "o")} />
      <rect x="74" y="66" width="7" height="14" rx="2" fill={u(p, "l")} />
      <path d="M50 60 h14 l-8 20 h-6z" fill="#fff" opacity=".12" />
      {/* door */}
      <rect x="92" y="58" width="20" height="30" rx="3" fill={u(p, "g")} />
      <circle cx="107" cy="74" r="1.6" fill="#ecffb5" />
      {/* awning */}
      <path d="M38 36 H119 L133 28 H52Z" fill="#0f5c4d" />
      {stripes.map((x, n) => (
        <path key={x} d={`M${x} 36 h13.5 v10 a6.75 6.75 0 0 1 -13.5 0z`} fill={n % 2 ? u(p, "c") : u(p, "g")} />
      ))}
      <Gloss d="M40 37 h78 v3 h-78z" />
      {/* price tag */}
      <g className="ia-float" filter={u(p, "e")}>
        <path d="M124 50 h18 a4 4 0 0 1 4 4 v12 a4 4 0 0 1 -4 4 h-18 l-8 -10z" fill={u(p, "d")} />
        <circle cx="122" cy="60" r="2" fill="#fff" />
        <text x="135" y="64" textAnchor="middle" fontSize="11" fontWeight="800" fill="#c8f169">৳</text>
      </g>
    </g>
  );
}

function Buy({ p }: { p: string }) {
  return (
    <g>
      <Shadow p={p} rx={50} />
      {/* RFQ doc behind */}
      <g className="ia-float" filter={u(p, "e")}>
        <g transform="translate(8 10) rotate(-10 34 42)">
          <rect x="18" y="20" width="32" height="40" rx="5" fill={u(p, "c")} />
          {[30, 39, 48].map((y, n) => (
            <g key={y}>
              <rect x="23" y={y - 3} width="6" height="6" rx="2" fill={n < 2 ? "#1d7a65" : "#cfe5db"} />
              <rect x="32" y={y - 1.5} width={n === 2 ? 10 : 13} height="3" rx="1.5" fill="#a9d3c3" />
            </g>
          ))}
        </g>
      </g>
      {/* bag */}
      <path d="M110 40 L124 32 V80 L110 88Z" fill={u(p, "d")} />
      <path d="M52 40 L66 32 H124 L110 40Z" fill="#0a3b32" />
      <path d="M64 38 q0 -26 20 -26 q20 0 20 26" fill="none" stroke="#0a3b32" strokeWidth="5" strokeLinecap="round" />
      <path d="M63 37 q0 -26 20 -26 q20 0 20 26" fill="none" stroke="#3f9580" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
      <rect x="50" y="40" width="62" height="48" rx="6" fill={u(p, "g")} />
      <Gloss d="M55 44 h7 v38 a3 3 0 0 1 -3 3 h-1 a3 3 0 0 1 -3 -3z" />
      <g filter={u(p, "e")}>
        <rect x="68" y="54" width="30" height="20" rx="6" fill={u(p, "l")} />
        <path d="M76 64 l4 4 l9 -9" fill="none" stroke="#0c4b3f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Coins p={p} x={134} y={82} n={3} />
      <Coins p={p} x={120} y={90} n={1} />
    </g>
  );
}

function Institution({ p }: { p: string }) {
  const cols = [50, 66, 82, 98];
  return (
    <g>
      <Shadow p={p} rx={50} />
      {/* steps */}
      <rect x="32" y="80" width="98" height="9" rx="3" fill={u(p, "s")} />
      <rect x="36" y="76" width="90" height="7" rx="3" fill={u(p, "c")} />
      {/* side + back wall */}
      <path d="M120 44 L134 36 V74 L120 78Z" fill={u(p, "s")} />
      <rect x="42" y="44" width="78" height="34" rx="2" fill="#e2f1ea" />
      <rect x="73" y="56" width="16" height="22" rx="8" fill={u(p, "d")} opacity=".9" />
      {/* columns */}
      {cols.map((x) => (
        <g key={x}>
          <rect x={x} y="46" width="10" height="31" rx="3" fill={u(p, "gh")} />
          <rect x={x - 2} y="74" width="14" height="4" rx="1.5" fill="#cfe5db" />
        </g>
      ))}
      {/* entablature + roof */}
      <rect x="38" y="38" width="86" height="9" rx="2.5" fill={u(p, "c")} />
      <path d="M124 38 L138 30 V38 L124 47Z" fill={u(p, "s")} />
      <path d="M81 14 L126 38 L140 30 L95 6Z" fill={u(p, "d")} />
      <path d="M36 38 L81 14 L126 38Z" fill={u(p, "g")} />
      <Gloss d="M46 35 L81 17 L86 20 L54 36Z" />
      <circle cx="81" cy="29" r="4.5" fill={u(p, "b")} />
      {/* certificate badge */}
      <g className="ia-float" filter={u(p, "e")}>
        <rect x="124" y="50" width="28" height="22" rx="4" fill={u(p, "c")} />
        <rect x="129" y="55" width="14" height="3" rx="1.5" fill="#0c4b3f" />
        <rect x="129" y="61" width="16" height="2.5" rx="1.25" fill="#a9d3c3" />
        <path d="M143 70 l-2 8 l4 -2 l4 2 l-2 -8" fill="#1d7a65" />
        <circle cx="145" cy="68" r="5" fill={u(p, "b")} />
      </g>
    </g>
  );
}

export function IntentArt({ intent, className }: { intent: Intent; className?: string }) {
  const p = `ia${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="8 0 148 100" className={className} aria-hidden>
      <Defs p={p} />
      {intent === "learn" ? <Learn p={p} /> : intent === "sell" ? <Sell p={p} /> : intent === "buy" ? <Buy p={p} /> : <Institution p={p} />}
    </svg>
  );
}
