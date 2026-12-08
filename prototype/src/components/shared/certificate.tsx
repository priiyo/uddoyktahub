"use client";

import { forwardRef, useId } from "react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { LOGO } from "@/components/shared/logo";
import type { Certificate } from "@/data/types";
import { CERT_H, CERT_W, certFontCss } from "./certificate-export";

const F = {
  cinzel: "'UH Cert Cinzel', Cinzel, Georgia, serif",
  script: "'UH Cert Script', 'Great Vibes', cursive",
  sign: "'UH Cert Sign', Allura, cursive",
  serif: "'UH Cert Serif', 'Cormorant Garamond', Georgia, serif",
  sans: "'UH Cert Sans', 'Inter Variable', Inter, sans-serif",
  bn: "'UH Cert Bangla', 'UH Cert Sans', 'Hind Siliguri', sans-serif",
  logo: "'Outfit Logo', 'UH Cert Sans', sans-serif",
};

/** Rough width estimate so long names and titles shrink instead of running off the page. */
function fit(text: string, size: number, em: number, maxW: number, min: number, spacing = 0) {
  const est = text.length * (size * em + spacing);
  const s = est > maxW ? Math.max(min, Math.floor((size * maxW) / est)) : size;
  const over = text.length * (s * em + spacing) > maxW;
  return { fontSize: s, ...(over ? { textLength: maxW, lengthAdjust: "spacingAndGlyphs" as const } : {}) };
}

const SEAL = (() => {
  const cx = 300, cy = 1130, n = 40, R = 162, r = 146, p: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n, rad = i % 2 ? r : R;
    p.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(" ");
})();

/**
 * Premium course completion certificate (Boss-approved design, 08 Dec 2026; FR-LMS-012).
 * One SVG at 2000x1414 (A4 landscape ratio) that scales to any width; the ref is used to
 * download it as PNG or PDF. Fills in the learner, course, trainer, date and UH-CRT code.
 */
export const CertificateArt = forwardRef<SVGSVGElement, { c: Certificate; big?: boolean; className?: string }>(function CertificateArt({ c, className }, ref) {
  const { tx, L, date, lang } = useI18n();
  const st = useApp();
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (k: string) => `uhc${raw}${k}`;
  const u = (k: string) => `url(#${id(k)})`;
  const learner = st.users.find((x) => x.id === c.userId);
  const course = st.courses.find((x) => x.id === c.courseId);
  const trainer = course ? st.users.find((x) => x.id === course.trainerId) : undefined;
  const bn = lang === "bn";

  const name = learner ? (bn ? learner.nameBn : learner.name) : "";
  const title = L(course?.title) ?? "";
  const otherTitle = course ? (bn ? course.title.en : course.title.bn) : "";
  const trainerName = trainer ? (bn ? trainer.nameBn : trainer.name) : tx("UddoyktaHub Academy", "উদ্যোক্তাহাব একাডেমি");
  const sig = trainer?.name ?? "UddoyktaHub";
  const issued = date(c.issuedAt, "long");
  const revoked = c.status === "revoked";

  const nameFit = bn ? fit(name, 120, 0.62, 1400, 64) : fit(name, 168, 0.4, 1400, 80);
  const titleFit = bn ? fit(title, 52, 0.6, 1500, 30) : fit(title, 50, 0.66, 1500, 28, 4);
  const subText = bn ? otherTitle : `${otherTitle} কোর্সটি সফলভাবে সম্পন্ন করেছেন`;
  const subFit = bn ? fit(subText, 36, 0.42, 1400, 22) : fit(subText, 27, 0.5, 1400, 18);
  const sigFit = fit(sig, 72, 0.36, 380, 40);

  const label = (en: string, b: string) => (bn ? b : en.toUpperCase());
  const lblFont = bn ? F.bn : F.sans;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${CERT_W} ${CERT_H}`}
      className={className ?? "block h-auto w-full rounded-md shadow-[0_18px_40px_-18px_rgba(15,61,51,0.45)]"}
      role="img"
      aria-label={tx(`Certificate ${c.code}: ${name} completed ${title} on ${issued}`, `সনদ ${c.code}: ${name} ${issued} তারিখে ${title} সম্পন্ন করেছেন`)}
    >
      <style>{certFontCss()}</style>
      <defs>
        <filter id={id("paper")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 .07" /></feComponentTransfer>
        </filter>
        <filter id={id("fiber")}>
          <feTurbulence type="fractalNoise" baseFrequency=".012 .2" numOctaves="2" seed="9" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 .05" /></feComponentTransfer>
        </filter>
        <radialGradient id={id("vig")} cx="50%" cy="55%" r="75%"><stop offset="60%" stopColor="#fff" stopOpacity="0" /><stop offset="100%" stopColor="#C9B48A" stopOpacity=".35" /></radialGradient>
        <linearGradient id={id("green")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#071F1A" /><stop offset=".45" stopColor="#0B2E27" /><stop offset="1" stopColor="#11604F" /></linearGradient>
        <linearGradient id={id("green2")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0F5C4D" /><stop offset="1" stopColor="#1A7A64" /></linearGradient>
        <linearGradient id={id("gold")} x1="0" y1="0" x2="1" y2=".25">
          {[["0", "#8A5A12"], [".12", "#D9982F"], [".24", "#FBE6AE"], [".36", "#E8A33D"], [".5", "#9C6518"], [".64", "#F3CF7E"], [".76", "#FFF3CF"], [".88", "#C98B2B"], ["1", "#7A4E10"]].map(([o, col]) => <stop key={o} offset={o} stopColor={col} />)}
        </linearGradient>
        <linearGradient id={id("foil")} x1="0" y1="0" x2=".15" y2="1">
          {[["0", "#7A4E10"], [".18", "#C98B2B"], [".38", "#F9E2A4"], [".52", "#E8A33D"], [".66", "#A8701E"], [".82", "#F6D58A"], ["1", "#B97F22"]].map(([o, col]) => <stop key={o} offset={o} stopColor={col} />)}
        </linearGradient>
        <linearGradient id={id("goldV")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF1C4" /><stop offset=".3" stopColor="#E8A33D" /><stop offset=".55" stopColor="#9C6518" /><stop offset=".8" stopColor="#F0C873" /><stop offset="1" stopColor="#8A5A12" /></linearGradient>
        <linearGradient id={id("rule")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B07A22" stopOpacity="0" /><stop offset=".15" stopColor="#B07A22" /><stop offset=".5" stopColor="#F3D58E" /><stop offset=".85" stopColor="#B07A22" /><stop offset="1" stopColor="#B07A22" stopOpacity="0" /></linearGradient>
        <radialGradient id={id("goldR")} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#FFF6D8" /><stop offset=".25" stopColor="#F6D58A" /><stop offset=".55" stopColor="#E0A040" /><stop offset=".8" stopColor="#A86F1C" /><stop offset="1" stopColor="#6E450C" /></radialGradient>
        <radialGradient id={id("greenR")} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#1E7A64" /><stop offset=".6" stopColor="#123F35" /><stop offset="1" stopColor="#08241E" /></radialGradient>
        <linearGradient id={id("box")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#F6ECD6" stopOpacity=".7" /></linearGradient>
        <filter id={id("bevel")} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b" />
          <feSpecularLighting in="b" surfaceScale="4" specularConstant=".9" specularExponent="22" lightingColor="#FFF4D6" result="s"><feDistantLight azimuth="235" elevation="38" /></feSpecularLighting>
          <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
          <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".75" k4="0" />
        </filter>
        <filter id={id("drop")} x="-10%" y="-20%" width="120%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#04140F" floodOpacity=".45" /></filter>
        <filter id={id("dropS")} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#2A1A04" floodOpacity=".4" /></filter>
        <filter id={id("soft")} x="-5%" y="-20%" width="110%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0F3D33" floodOpacity=".14" /></filter>
        <filter id={id("title")} x="-5%" y="-20%" width="110%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="#000" floodOpacity=".5" /></filter>
        <filter id={id("seal")} x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="4" dy="16" stdDeviation="14" floodColor="#2A1A04" floodOpacity=".42" /></filter>
        <filter id={id("emb")}><feDropShadow dx="0" dy="-1.5" stdDeviation=".3" floodColor="#000" floodOpacity=".45" /><feDropShadow dx="0" dy="1.5" stdDeviation=".3" floodColor="#FFF6D8" floodOpacity=".8" /></filter>
        <pattern id={id("guil")} width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 30 Q15 0 30 30 T60 30" fill="none" stroke="#fff" strokeOpacity=".035" strokeWidth="2" /><path d="M0 30 Q15 60 30 30 T60 30" fill="none" stroke="#fff" strokeOpacity=".035" strokeWidth="2" /></pattern>
        <path id={id("ring")} d="M300,1130 m-104,0 a104,104 0 1,1 208,0 a104,104 0 1,1 -208,0" />
      </defs>

      {/* paper */}
      <rect width={CERT_W} height={CERT_H} fill="#FBF7EE" />
      <rect width={CERT_W} height={CERT_H} filter={u("fiber")} />
      <rect width={CERT_W} height={CERT_H} filter={u("paper")} />
      <rect width={CERT_W} height={CERT_H} fill={u("vig")} />

      {/* top waves */}
      <path d="M0 0H2000V210C1760 330 1520 420 1160 392C780 362 430 590 0 540Z" fill={u("green2")} filter={u("drop")} />
      <path d="M0 492C430 548 770 318 1160 345C1520 370 1760 280 2000 150V196C1760 318 1520 404 1160 380C780 352 430 590 0 552Z" fill={u("gold")} filter={u("bevel")} />
      <path d="M0 0H2000V128C1760 250 1520 352 1160 326C770 298 430 524 0 470Z" fill={u("green")} filter={u("drop")} />
      <path d="M0 0H2000V128C1760 250 1520 352 1160 326C770 298 430 524 0 470Z" fill={u("guil")} />
      <path d="M0 420C380 452 700 270 1100 262C1320 258 1460 300 1560 290C1380 330 1250 300 1100 300C720 300 400 480 0 450Z" fill={u("gold")} filter={u("bevel")} opacity=".95" />
      <path d="M0 566C430 610 780 392 1160 412C1520 432 1760 346 2000 236" fill="none" stroke={LOGO.lime} strokeWidth="3" opacity=".9" />
      <path d="M0 578C430 624 780 404 1160 424C1520 444 1760 358 2000 248" fill="none" stroke={u("gold")} strokeWidth="1.5" opacity=".7" />
      <path d="M0 500C430 556 770 326 1160 352C1520 377 1760 288 2000 160" fill="none" stroke="#FFF7DE" strokeWidth="2" opacity=".55" />

      {/* bottom accents */}
      <path d="M1180 1414C1480 1400 1760 1350 2000 1236V1414Z" fill={u("gold")} filter={u("bevel")} />
      <path d="M1300 1414C1560 1404 1800 1362 2000 1272V1414Z" fill={u("green")} filter={u("drop")} />
      <path d="M1100 1400C1440 1386 1740 1332 2000 1212" fill="none" stroke={LOGO.lime} strokeWidth="2.5" opacity=".85" />
      <path d="M0 1300C140 1330 300 1380 420 1414H0Z" fill={u("green2")} opacity=".9" />
      <path d="M0 1286C150 1316 310 1366 440 1414" fill="none" stroke={u("gold")} strokeWidth="5" />

      {/* frame */}
      <rect x="26" y="26" width="1948" height="1362" rx="6" fill="none" stroke={u("gold")} strokeWidth="3" />
      <rect x="38" y="38" width="1924" height="1338" rx="4" fill="none" stroke="#E8C77E" strokeWidth="1" opacity=".8" />

      {/* title block */}
      <text x="150" y="180" fontFamily={F.cinzel} fontWeight="700" fontSize="104" letterSpacing="18" fill={u("foil")} filter={u("title")}>CERTIFICATE</text>
      <line x1="150" y1="231" x2="214" y2="231" stroke={LOGO.lime} strokeWidth="2" />
      <text x="232" y="240" fontFamily={F.cinzel} fontWeight="500" fontSize="28" letterSpacing="12" fill={LOGO.ivory}>of Course Completion</text>
      <text x="150" y="286" fontFamily={F.bn} fontWeight="500" fontSize="27" fill="#E8C77E">কোর্স সমাপনী সনদ</text>

      {/* logo */}
      <g transform="translate(1466 76) scale(1.62)" filter={u("dropS")}>
        <rect x="4.6" y="4.6" width="54.8" height="54.8" rx="17" fill={LOGO.green} stroke={u("foil")} strokeWidth="1.6" />
        <path d="M32 56V35" stroke={LOGO.ivory} strokeWidth="3" strokeLinecap="round" />
        <path d="M32 37C32 25 41 20 50 20C50 32 43 37 32 37Z" fill={LOGO.gold} />
        <path d="M32 44C32 35 23 30 15 30C15 40 22 44 32 44Z" fill={LOGO.lime} />
      </g>
      <text x="1592" y="138" fontFamily={F.logo} fontWeight="700" fontSize="46" fill={LOGO.ivory}>Uddoykta<tspan fill={LOGO.gold}>Hub</tspan></text>
      <text x="1594" y="168" fontFamily={F.sans} fontWeight="500" fontSize="15" letterSpacing="4" fill="#9FC7B8">ACADEMY</text>

      {/* body */}
      <text x="1000" y="580" textAnchor="middle" fontFamily={lblFont} fontWeight={bn ? 500 : 600} fontSize={bn ? 30 : 22} letterSpacing={bn ? 0 : 8} fill="#6A7A74">{bn ? "এই সনদটি গর্বের সাথে প্রদান করা হলো" : "THIS CERTIFICATE IS PROUDLY PRESENTED TO"}</text>
      <text x="1000" y={bn ? 728 : 738} textAnchor="middle" fontFamily={bn ? F.bn : F.script} fontWeight={bn ? 600 : 400} {...nameFit} fill="#0F3D33" filter={u("soft")}>{name}</text>
      <g transform="translate(1000 812)">
        <line x1="-300" y1="0" x2="-22" y2="0" stroke={u("gold")} strokeWidth="2" />
        <line x1="22" y1="0" x2="300" y2="0" stroke={u("gold")} strokeWidth="2" />
        <rect x="-9" y="-9" width="18" height="18" transform="rotate(45)" fill={u("goldR")} filter={u("dropS")} />
        <circle cx="-36" r="3.5" fill={LOGO.lime} /><circle cx="36" r="3.5" fill={LOGO.lime} />
      </g>
      <text x="1000" y="868" textAnchor="middle" fontFamily={bn ? F.bn : F.serif} fontStyle={bn ? "normal" : "italic"} fontWeight="500" fontSize={bn ? 30 : 36} fill="#4A5A55">{bn ? "নিচের কোর্সটি সফলভাবে সম্পন্ন করার জন্য" : "for successfully completing the course"}</text>
      <text x="1000" y="940" textAnchor="middle" fontFamily={bn ? F.bn : F.cinzel} fontWeight="600" letterSpacing={bn ? 0 : 4} {...titleFit} fill="#0F5C4D">{title}</text>
      {otherTitle && <text x="1000" y="996" textAnchor="middle" fontFamily={bn ? F.serif : F.bn} fontStyle={bn ? "italic" : "normal"} fontWeight="500" {...subFit} fill="#6A7A74">{subText}</text>}

      {/* date */}
      <text x="800" y="1192" textAnchor="middle" fontFamily={bn ? F.bn : F.serif} fontWeight="600" fontSize={bn ? 32 : 34} fill="#22312D">{issued}</text>
      <rect x="620" y="1205" width="360" height="2" fill={u("rule")} />
      <text x="800" y="1240" textAnchor="middle" fontFamily={lblFont} fontWeight="600" fontSize={bn ? 22 : 19} letterSpacing={bn ? 0 : 5} fill="#0F3D33">{label("Date", "তারিখ")}</text>
      <text x="800" y="1268" textAnchor="middle" fontFamily={lblFont} fontWeight="500" fontSize="17" fill="#7A8783">{tx("Completion date", "সমাপনীর তারিখ")}</text>

      {/* signature */}
      <text x="1220" y="1186" textAnchor="middle" fontFamily={F.sign} {...sigFit} fill="#1B3A5C" transform="rotate(-4 1220 1170)">{sig}</text>
      <rect x="1040" y="1205" width="360" height="2" fill={u("rule")} />
      <text x="1220" y="1240" textAnchor="middle" fontFamily={lblFont} fontWeight="600" fontSize={bn ? 22 : 19} letterSpacing={bn ? 0 : 5} fill="#0F3D33">{bn ? trainerName : trainerName.toUpperCase()}</text>
      <text x="1220" y="1268" textAnchor="middle" fontFamily={lblFont} fontWeight="500" fontSize="17" fill="#7A8783">{tx("Course Trainer", "কোর্স প্রশিক্ষক")}</text>

      {/* verify box */}
      <rect x="1520" y="1112" width="330" height="148" rx="14" fill={u("box")} stroke="#D9B66A" strokeWidth="1.5" filter={u("soft")} />
      <text x="1546" y="1148" fontFamily={lblFont} fontWeight="600" fontSize={bn ? 18 : 14} letterSpacing={bn ? 0 : 4} fill="#8A6A2A">{label("Certificate ID", "সনদ আইডি")}</text>
      <text x="1546" y="1186" fontFamily="ui-monospace, 'JetBrains Mono', Menlo, monospace" fontWeight="600" fontSize="25" letterSpacing="1" fill="#0F3D33">{<Code v={c.code} />}</text>
      <text x="1546" y="1214" fontFamily={lblFont} fontWeight="500" fontSize="15" fill="#5F6F6A">{tx("Verify at", "যাচাই করুন")}</text>
      <text x="1546" y="1236" fontFamily={F.sans} fontWeight="600" fontSize="14.5" fill="#0F5C4D">uddoyktahub.vercel.app/verify-certificate</text>

      {/* seal */}
      <g filter={u("seal")}>
        <path d="M250 1200L196 1356L238 1330L262 1376L312 1222Z" fill="#0B2E27" />
        <path d="M250 1200L196 1356L238 1330L262 1376L312 1222Z" fill={u("green2")} opacity=".85" />
        <path d="M214 1300L264 1214" stroke={u("gold")} strokeWidth="5" />
        <path d="M350 1200L404 1356L362 1330L338 1376L288 1222Z" fill="#0B2E27" />
        <path d="M350 1200L404 1356L362 1330L338 1376L288 1222Z" fill={u("green")} opacity=".9" />
        <path d="M386 1300L336 1214" stroke={u("gold")} strokeWidth="5" />
        <polygon points={SEAL} fill={u("goldV")} filter={u("bevel")} />
      </g>
      <circle cx="300" cy="1130" r="136" fill={u("goldR")} filter={u("bevel")} />
      <circle cx="300" cy="1130" r="128" fill="none" stroke="#7A4E10" strokeWidth="1.5" opacity=".6" />
      <circle cx="300" cy="1130" r="84" fill="none" stroke="#FFF1C4" strokeWidth="2" opacity=".8" />
      <text fontFamily={F.cinzel} fontWeight="700" fontSize="19" letterSpacing="5.2" fill="#6E450C" filter={u("emb")}><textPath href={`#${id("ring")}`}>UDDOYKTAHUB ACADEMY ✦ COURSE COMPLETION ✦</textPath></text>
      <circle cx="300" cy="1130" r="78" fill={u("greenR")} stroke={LOGO.gold} strokeWidth="3" />
      <circle cx="300" cy="1130" r="70" fill="none" stroke={LOGO.lime} strokeWidth="1" opacity=".5" />
      <g transform="translate(252 1076) scale(1.5)" filter={u("dropS")}>
        <path d="M32 56V35" stroke={LOGO.ivory} strokeWidth="3" strokeLinecap="round" />
        <path d="M32 37C32 25 41 20 50 20C50 32 43 37 32 37Z" fill={LOGO.gold} />
        <path d="M32 44C32 35 23 30 15 30C15 40 22 44 32 44Z" fill={LOGO.lime} />
      </g>
      <ellipse cx="262" cy="1060" rx="56" ry="26" fill="#fff" opacity=".18" transform="rotate(-30 262 1060)" />

      {/* demo footer */}
      <text x="1000" y="1366" textAnchor="middle" fontFamily={lblFont} fontWeight="600" fontSize={bn ? 19 : 15} letterSpacing={bn ? 0 : 5} fill="#B07A22">{bn ? <><tspan fontFamily={F.sans} letterSpacing="3">DEMO</tspan> · নমুনা সনদ · আসল সনদ নয়</> : "DEMO · SAMPLE CERTIFICATE · NOT A REAL CREDENTIAL"}</text>

      {revoked && (
        <g transform="rotate(-14 1000 760)" opacity=".85">
          <rect x="640" y="660" width="720" height="200" rx="18" fill="none" stroke="#B42318" strokeWidth="10" />
          <text x="1000" y="800" textAnchor="middle" fontFamily={bn ? F.bn : F.cinzel} fontWeight="700" fontSize={bn ? 110 : 120} letterSpacing={bn ? 0 : 16} fill="#B42318">{bn ? "বাতিল" : "REVOKED"}</text>
        </g>
      )}
    </svg>
  );
});
