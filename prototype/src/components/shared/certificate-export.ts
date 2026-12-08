/**
 * Certificate download helpers (FR-LMS-012). The certificate is one SVG; to download it we
 * embed its fonts as data URLs, draw it on a canvas and save a PNG, or print it as a PDF.
 * Fonts: SIL OFL faces self-hosted in /public/fonts/certificate (latin + bengali subsets).
 */

export const CERT_W = 2000;
export const CERT_H = 1414;

type Face = { family: string; file: string; weight: string; style?: string; range?: string };

const BN = "U+0951-0952, U+0964-0965, U+0980-09FE, U+200C-200D, U+25CC";
const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212, U+FEFF, U+FFFD";

export const CERT_FACES: Face[] = [
  { family: "UH Cert Cinzel", file: "cinzel-latin.woff2", weight: "400 900" },
  { family: "UH Cert Script", file: "great-vibes-latin.woff2", weight: "400" },
  { family: "UH Cert Sign", file: "allura-latin.woff2", weight: "400" },
  { family: "UH Cert Serif", file: "cormorant-latin.woff2", weight: "300 700" },
  { family: "UH Cert Serif", file: "cormorant-italic-latin.woff2", weight: "300 700", style: "italic" },
  { family: "UH Cert Sans", file: "inter-latin.woff2", weight: "100 900" },
  { family: "UH Cert Bangla", file: "hind-500-bengali.woff2", weight: "500", range: BN },
  { family: "UH Cert Bangla", file: "hind-500-latin.woff2", weight: "500", range: LATIN },
  { family: "UH Cert Bangla", file: "hind-600-bengali.woff2", weight: "600", range: BN },
  { family: "UH Cert Bangla", file: "hind-600-latin.woff2", weight: "600", range: LATIN },
];
const LOGO_FACE: Face = { family: "Outfit Logo", file: "../outfit-700.woff2", weight: "700" };

const faceCss = (f: Face, src: string) =>
  `@font-face{font-family:"${f.family}";src:url("${src}") format("woff2");font-weight:${f.weight};font-style:${f.style ?? "normal"};${f.range ? `unicode-range:${f.range};` : ""}font-display:swap}`;

/** @font-face rules for the page itself (served files). */
export const certFontCss = () => CERT_FACES.map((f) => faceCss(f, `/fonts/certificate/${f.file}`)).join("\n");

let embedded: Promise<string> | null = null;
/** Same rules with each font inlined, so the SVG renders correctly as an image. */
function embeddedFontCss() {
  embedded ??= Promise.all(
    [...CERT_FACES, LOGO_FACE].map(async (f) => {
      const res = await fetch(`/fonts/certificate/${f.file}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return faceCss(f, `data:font/woff2;base64,${btoa(bin)}`);
    }),
  ).then((r) => r.join("\n"));
  return embedded;
}

async function renderPng(svg: SVGSVGElement, scale = 1.5): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(CERT_W));
  clone.setAttribute("height", String(CERT_H));
  clone.removeAttribute("class");
  clone.removeAttribute("style");
  clone.querySelectorAll("style").forEach((el) => el.remove());
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await embeddedFontCss();
  clone.insertBefore(style, clone.firstChild);
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error("render failed")); img.src = url; });
    // Give embedded fonts a beat to settle inside the image before drawing.
    await new Promise((r) => setTimeout(r, 120));
    const canvas = document.createElement("canvas");
    canvas.width = CERT_W * scale;
    canvas.height = CERT_H * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadCertificatePng(svg: SVGSVGElement, code: string) {
  const data = await renderPng(svg);
  const a = document.createElement("a");
  a.href = data;
  a.download = `${code}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Opens a print window with the certificate on an A4 landscape page ("Save as PDF"). */
export async function printCertificatePdf(svg: SVGSVGElement, code: string) {
  const w = window.open("", "_blank");
  if (!w) throw new Error("popup blocked");
  w.document.write(`<!doctype html><title>${code}</title><p style="font:14px sans-serif;padding:24px">Preparing certificate…</p>`);
  const data = await renderPng(svg, 2);
  w.document.open();
  w.document.write(`<!doctype html><html><head><title>${code}</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center;background:#fff}img{width:100vw;height:auto;max-height:100vh;object-fit:contain}</style></head><body><img src="${data}" alt="Certificate ${code}"></body></html>`);
  w.document.close();
  const img = w.document.querySelector("img");
  const go = () => { w.focus(); w.print(); };
  if (img && !img.complete) img.onload = go; else setTimeout(go, 50);
}
