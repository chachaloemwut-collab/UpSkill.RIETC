/**
 * Certificate artwork: a pure function from the stored snapshot to a self-contained HTML page (A4 landscape).
 * Supports 6 genuinely distinct designs × 8 vibrant colour palettes (48 combinations) with clean, natural
 * top-to-bottom Thai wording, 3D-style metallic embossed seal, and 0/1/2/3 per-course co-signers.
 * No I/O and no network: fonts, QR code and background arrive as data: URLs, every text field is HTML-escaped.
 */
import { formatStudyDurationTh } from "@upskill/core";
import {
  CERTIFICATE_BLESSING,
  CERTIFICATE_INTRO,
  CERTIFICATE_TITLE,
  MAX_COURSE_SIGNERS,
  buildCircularTextArcPath,
  buildCryptoFingerprintGlyph,
  buildHologramKinegramPath,
  buildLatentIdentityText,
  buildSecurityMandala,
  buildSecurityMicroText,
  buildSecurityWaveRibbon,
  buildSineTextWavePath,
  certificateAchievement,
  certificateSummaryEn,
  formatCertificateCourseTitle,
  formalThaiDate,
  hashCertificateSeed,
  parseCertificateTemplateKey,
  thaiDigits,
  DEFAULT_ISSUER_EN,
  DEFAULT_ISSUER_TH,
  type CertificateDesignKey,
  type CertificateDisplay,
  type CertificatePalette,
  type CertificateSignerView,
} from "@upskill/core/certificate-patterns";

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface CertificateView {
  code: string;
  documentType: string;
  documentName: string;
  recipientName: string;
  recipientNameEn?: string | null;
  courseTitle: string;
  signerName: string;
  signerTitle: string | null;
  achievement: string | null;
  approvedTransfer?: boolean;
  studySec: number;
  quizScore: string | number;
  issuedAt: Date;
  expiresAt: Date | null;
  template: string;
  textAlign: string;
  visualDigest: string;
  display: CertificateDisplay;
}

export interface CertificateAssets {
  fontCss: string;
  qrDataUrl: string;
  verifyUrl: string;
  backgroundDataUrl: string;
  emblemDataUrl?: string;
  brandDataUrl?: string;
  signatureDataUrl?: string;
  signers?: CertificateSignerView[];
}

const BRAND = "UpskillReskill.RIETC";

const fit = (text: string, steps: [number, number][], fallback: number) => {
  const n = [...text].length;
  for (const [max, pt] of steps) if (n <= max) return pt;
  return fallback;
};

const f = (n: number) => n.toFixed(2);

/** Guilloche rosette: phase-shifted wavy rings used inside the embossed seal and fallback emblem. */
export function rosette(cx: number, cy: number, r: number, opts: { lobes?: number; rings?: number; amp?: number; stroke: string; width: number; opacity?: number }) {
  const { lobes = 18, rings = 6, amp = 0.11, stroke, width, opacity = 1 } = opts;
  const paths: string[] = [];
  for (let i = 0; i < rings; i++) {
    const phase = (i / rings) * Math.PI * 2 / lobes;
    const pts: string[] = [];
    for (let s = 0; s <= 360; s++) {
      const t = (s / 360) * Math.PI * 2;
      const rr = r * (1 - amp + amp * Math.sin(lobes * (t + phase)));
      pts.push(`${f(cx + rr * Math.cos(t))},${f(cy + rr * Math.sin(t))}`);
    }
    paths.push(`M${pts.join("L")}Z`);
  }
  return `<path d="${paths.join(" ")}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}"/>`;
}

/** 3D-style embossed metallic gold & theme-gradient seal with twin satin ribbon tails. */
function seal(p: CertificatePalette, year: string, isTest: boolean) {
  const ringText = isTest ? "TEST / DEVELOPMENT · NOT A REAL CREDENTIAL ·" : "DIGITALLY SIGNED · ED25519 · VERIFIABLE ONLINE ·";
  const coreA = isTest ? "#b91c1c" : p.frame;
  const coreB = isTest ? "#dc2626" : p.inner;
  return `<svg class="seal" viewBox="0 0 110 118" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <path id="sealRing" d="M55,50 m-36.5,0 a36.5,36.5 0 1,1 73,0 a36.5,36.5 0 1,1 -73,0"/>
      <linearGradient id="sealGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.accent}"/>
        <stop offset="45%" stop-color="${p.goldLight}"/>
        <stop offset="100%" stop-color="${p.accent}"/>
      </linearGradient>
      <linearGradient id="sealCore" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${coreA}"/>
        <stop offset="100%" stop-color="${coreB}"/>
      </linearGradient>
    </defs>
    <path d="M35 73 L23 114 L38 106 L48 115 L52 77 Z" fill="url(#sealCore)" opacity="0.95"/>
    <path d="M75 73 L87 114 L72 106 L62 115 L58 77 Z" fill="${isTest ? "#991b1b" : p.vibrant}" opacity="0.88"/>
    <path d="M38.5 77 L30 108" stroke="url(#sealGold)" stroke-width="1.2" opacity="0.95"/>
    <path d="M71.5 77 L80 108" stroke="url(#sealGold)" stroke-width="1.2" opacity="0.95"/>
    ${rosette(55, 50, 47.5, { lobes: 32, rings: 5, amp: 0.055, stroke: p.accent, width: 0.52, opacity: 0.95 })}
    <circle cx="55" cy="50" r="42.5" fill="#ffffff" stroke="url(#sealGold)" stroke-width="2.2"/>
    <circle cx="55" cy="50" r="39.8" fill="none" stroke="${coreA}" stroke-width="0.45" opacity="0.6"/>
    <circle cx="55" cy="50" r="30.5" fill="none" stroke="url(#sealGold)" stroke-width="0.8"/>
    <text font-family="Prompt" font-weight="600" font-size="5.5" fill="${coreA}"><textPath href="#sealRing" textLength="226" lengthAdjust="spacing">${ringText}</textPath></text>
    ${rosette(55, 50, 27.2, { lobes: 14, rings: 4, amp: 0.12, stroke: p.vibrant, width: 0.35, opacity: 0.65 })}
    <circle cx="55" cy="50" r="20" fill="url(#sealCore)"/>
    <circle cx="55" cy="50" r="17.2" fill="none" stroke="url(#sealGold)" stroke-width="0.95"/>
    <path d="M47.2,46.4 l4.8,4.8 l10.2,-10.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="55" y="60.5" text-anchor="middle" font-family="Prompt" font-weight="600" font-size="5.3" letter-spacing=".4" fill="#fff">${esc(year)}</text>
  </svg>`;
}

/** Modern vibrant gradient & metallic gold diamond divider under the recipient name. */
function divider(p: CertificatePalette, widthMm: number) {
  const w = widthMm, m = w / 2;
  return `<svg class="divider" width="${w}mm" height="5mm" viewBox="0 0 ${w} 5" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="divGradL" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${p.vibrant}" stop-opacity="0"/>
        <stop offset="55%" stop-color="${p.inner}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${p.accent}" stop-opacity="1"/>
      </linearGradient>
      <linearGradient id="divGradR" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${p.accent}" stop-opacity="1"/>
        <stop offset="45%" stop-color="${p.inner}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${p.vibrant}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect x="0" y="2.15" width="${m - 6.5}" height="0.7" rx="0.35" fill="url(#divGradL)"/>
    <rect x="${m + 6.5}" y="2.15" width="${m - 6.5}" height="0.7" rx="0.35" fill="url(#divGradR)"/>
    <path d="M${m},0.35 L${m + 2.2},2.5 L${m},4.65 L${m - 2.2},2.5 Z" fill="${p.accent}"/>
    <path d="M${m - 4.8},1.45 L${m - 3.75},2.5 L${m - 4.8},3.55 L${m - 5.85},2.5 Z" fill="${p.vibrant}"/>
    <path d="M${m + 4.8},1.45 L${m + 5.85},2.5 L${m + 4.8},3.55 L${m + 3.75},2.5 Z" fill="${p.vibrant}"/>
  </svg>`;
}

const HOLO_KINEGRAM = buildHologramKinegramPath(285.8, 56, 3.6, 70);

/** Six distinct A4 landscape (297×210) SVG artworks + banknote-grade latent typographic & guilloché anti-counterfeiting layers. */
function frame(design: CertificateDesignKey, p: CertificatePalette, opts: { code: string; visualDigest: string; issuer: string; showSecurity: boolean }) {
  const W = 297, H = 210;
  const solid = Boolean(p.solid);
  const mainMid = solid ? p.frame : p.inner;
  const mainEnd = solid ? p.frame : p.vibrant;
  const brightStart = solid ? p.vibrant : p.inner;
  const brightEnd = solid ? p.vibrant : p.highlight;

  const cxCenter = design === "ribbon" ? 156 : 148.5;
  const cyCenter = 95;
  const secX0 = design === "ribbon" ? 31 : 22;
  const seed = `${opts.code}:${opts.visualDigest}`;
  const cleanIssuer = esc(opts.issuer.trim() || DEFAULT_ISSUER_TH);
  const mandala = opts.showSecurity ? buildSecurityMandala(cxCenter, cyCenter, seed) : null;
  const wavePhase = ((hashCertificateSeed(seed) >>> 12) % 360) * (Math.PI / 180);
  const secRibbon = opts.showSecurity
    ? buildSecurityWaveRibbon(secX0, 275, 147.5, { amp: 2.0, period: 17, strands: 5, phaseOffset: wavePhase })
    : "";
  const sineTextPath = opts.showSecurity ? buildSineTextWavePath(secX0 + 4, 271, 147.5, 1.55, 34) : "";
  const outerTextArc = opts.showSecurity ? buildCircularTextArcPath(cxCenter, cyCenter, 60.5, false) : "";
  const innerTextArc = opts.showSecurity ? buildCircularTextArcPath(cxCenter, cyCenter, 44.5, true) : "";
  const glyph = opts.showSecurity ? buildCryptoFingerprintGlyph(287.6, 134, 4.4, seed) : null;
  const microText = opts.showSecurity ? esc(buildSecurityMicroText(opts.code, opts.visualDigest)) : "";
  const latentIdentity = opts.showSecurity ? esc(buildLatentIdentityText(opts.issuer, 6)) : "";
  const topMicroIdentity = opts.showSecurity ? esc(buildLatentIdentityText(opts.issuer, 8)) : "";

  const corners = [[14.5, 14.5], [282.5, 14.5], [282.5, 195.5], [14.5, 195.5]] as const;

  const securityBg = mandala
    ? `<g class="security-guilloche security-typographic-weave" aria-hidden="true">
        <rect x="12" y="12" width="273" height="186" fill="url(#typoPaper)"/>
        <path d="${mandala.outerLace}" fill="none" stroke="${p.frame}" stroke-width="0.17" stroke-opacity="0.1"/>
        <path d="${mandala.midGold}" fill="none" stroke="${p.accent}" stroke-width="0.16" stroke-opacity="0.15"/>
        <path d="${mandala.innerCore}" fill="none" stroke="${p.vibrant}" stroke-width="0.14" stroke-opacity="0.11"/>
        <text font-family="Prompt, Sarabun, sans-serif" font-size="2.15" font-weight="600" letter-spacing="0.48" fill="${p.frame}" opacity="0.085"><textPath href="#typoArc1">${latentIdentity}</textPath></text>
        <text font-family="Prompt, Sarabun, sans-serif" font-size="1.85" font-weight="500" letter-spacing="0.42" fill="${p.accent}" opacity="0.11"><textPath href="#typoArc2">${latentIdentity}</textPath></text>
        <path d="${secRibbon}" fill="none" stroke="${p.frame}" stroke-width="0.16" stroke-opacity="0.16"/>
        <path d="${secRibbon}" fill="none" stroke="${p.accent}" stroke-width="0.1" stroke-opacity="0.22" stroke-dasharray="1.8 2.4"/>
        <text font-family="Prompt, Sarabun, sans-serif" font-size="1.45" font-weight="600" letter-spacing="0.34" fill="${p.frame}" opacity="0.19"><textPath href="#typoWave">${latentIdentity}</textPath></text>
      </g>`
    : "";

  const securityFg = glyph
    ? `<g class="security-foil" aria-hidden="true">
        <rect x="285.8" y="56" width="3.6" height="70" rx="1.8" fill="url(#holoGrad)" stroke="url(#goldFoil)" stroke-width="0.35"/>
        <path d="${HOLO_KINEGRAM}" fill="none" stroke="${p.frame}" stroke-width="0.18" stroke-opacity="0.35"/>
        <circle cx="287.6" cy="134" r="5.3" fill="#ffffff" stroke="url(#goldFoil)" stroke-width="0.5"/>
        <circle cx="287.6" cy="134" r="4.5" fill="url(#holoGrad)" opacity="0.35"/>
        <path d="${glyph.rays}" fill="none" stroke="${p.frame}" stroke-width="0.22" stroke-opacity="0.72"/>
        <path d="${glyph.polygon}" fill="${p.accent}" fill-opacity="0.28" stroke="${p.frame}" stroke-width="0.25"/>
        <path d="${glyph.ringBits}" fill="none" stroke="${p.vibrant}" stroke-width="0.45" stroke-linecap="round"/>
        ${design !== "arch" ? `<text font-family="Prompt, Sarabun, sans-serif" font-size="1.38" letter-spacing="0.24" fill="${p.frame}" opacity="0.26"><textPath href="#microTop">${topMicroIdentity}</textPath></text>` : ""}
        <text class="security-microtext" font-size="1.48" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" letter-spacing="0.22" fill="${p.frame}" opacity="0.38"><textPath href="#microLine">${microText}</textPath></text>
      </g>`
    : "";

  let body = "";
  if (design === "wave") {
    body = `
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#auroraTL)"/>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#auroraBR)"/>
      <path d="M0,0 L108,0 C74,10 42,32 14,82 L0,110 Z" fill="url(#waveSoft)"/>
      <path d="M0,0 L86,0 C58,12 34,34 15,72 L0,96 Z" fill="url(#waveBright)"/>
      <path d="M0,0 L64,0 C42,13 24,33 10,64 L0,82 Z" fill="url(#waveMain)"/>
      ${opts.showSecurity ? `<path d="M0,0 L86,0 C58,12 34,34 15,72 L0,96 Z" fill="url(#typoWeaveLight)"/><path d="M0,0 L64,0 C42,13 24,33 10,64 L0,82 Z" fill="url(#typoWeaveCross)"/>` : ""}
      <path d="M0,89 C18,50 44,22 88,0" fill="none" stroke="url(#goldFoil)" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M297,0 L214,0 C246,8 272,22 297,54 Z" fill="url(#waveSoft)"/>
      <path d="M297,0 L236,0 C260,8 279,21 297,44 Z" fill="url(#waveBright)" opacity="0.72"/>
      ${opts.showSecurity ? `<path d="M297,0 L236,0 C260,8 279,21 297,44 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <path d="M228,0 C256,9 278,24 297,48" fill="none" stroke="url(#goldFoil)" stroke-width="1.2" opacity="0.9"/>
      <path d="M297,210 L226,210 C258,202 280,184 297,138 Z" fill="url(#waveSoft)"/>
      <path d="M297,210 L244,210 C268,200 284,183 297,150 Z" fill="url(#waveBright)"/>
      <path d="M297,210 L260,210 C276,200 288,186 297,162 Z" fill="url(#waveMain)"/>
      ${opts.showSecurity ? `<path d="M297,210 L244,210 C268,200 284,183 297,150 Z" fill="url(#typoWeaveLight)"/><path d="M297,210 L260,210 C276,200 288,186 297,162 Z" fill="url(#typoWeaveCross)"/>` : ""}
      <path d="M297,146 C284,179 266,198 238,210" fill="none" stroke="url(#goldFoil)" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M0,210 L62,210 C36,203 16,190 0,164 Z" fill="url(#waveSoft)"/>
      <path d="M0,210 L44,210 C26,203 12,192 0,174 Z" fill="url(#waveBright)" opacity="0.75"/>
      ${opts.showSecurity ? `<path d="M0,210 L44,210 C26,203 12,192 0,174 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <path d="M0,170 C14,190 30,202 52,210" fill="none" stroke="url(#goldFoil)" stroke-width="1.15" opacity="0.9"/>
      <rect x="0" y="0" width="${W}" height="2.4" fill="url(#trimBar)"/>
      <rect x="0" y="${H - 2.4}" width="${W}" height="2.4" fill="url(#trimBar)"/>
      <rect x="9.5" y="9.5" width="278" height="191" rx="4.5" fill="none" stroke="url(#goldFoil)" stroke-width="0.9"/>
      <rect x="12" y="12" width="273" height="186" rx="3.2" fill="none" stroke="${p.inner}" stroke-width="0.3" opacity="0.45"/>`;
  } else if (design === "ribbon") {
    body = `
      <rect x="0" y="0" width="16.5" height="${H}" fill="url(#waveVert)"/>
      <path d="M0,0 L16.5,0 L16.5,64 L0,82 Z" fill="${p.frame}" opacity="0.48"/>
      <path d="M0,136 L16.5,118 L16.5,210 L0,210 Z" fill="${p.vibrant}" opacity="0.35"/>
      ${opts.showSecurity ? `<rect x="0" y="0" width="16.5" height="${H}" fill="url(#typoWeaveLight)"/><rect x="0" y="0" width="16.5" height="${H}" fill="url(#typoWeaveCross)"/>` : ""}
      <path d="M0,78 L16.5,60 M0,140 L16.5,122" stroke="${p.goldLight}" stroke-width="0.7" opacity="0.85"/>
      <rect x="16.5" y="0" width="1.8" height="${H}" fill="url(#goldFoil)"/>
      <rect x="19.6" y="0" width="0.5" height="${H}" fill="${p.vibrant}" opacity="0.55"/>
      <path d="M8.25,92 L12.8,105 L8.25,118 L3.7,105 Z" fill="none" stroke="${p.goldLight}" stroke-width="0.75" opacity="0.95"/>
      <path d="M8.25,97.5 L10.8,105 L8.25,112.5 L5.7,105 Z" fill="${p.goldLight}" opacity="0.9"/>
      <path d="M297,0 L248,0 L297,36 Z" fill="url(#waveBright)" opacity="0.78"/>
      <path d="M297,0 L264,0 L297,24 Z" fill="${p.frame}" opacity="0.85"/>
      ${opts.showSecurity ? `<path d="M297,0 L248,0 L297,36 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <line x1="244" y1="0" x2="297" y2="39" stroke="url(#goldFoil)" stroke-width="1.2"/>
      <path d="M297,210 L262,210 L297,184 Z" fill="url(#waveBright)" opacity="0.55"/>
      ${opts.showSecurity ? `<path d="M297,210 L262,210 L297,184 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <line x1="258" y1="210" x2="297" y2="181" stroke="url(#goldFoil)" stroke-width="1"/>
      <rect x="23" y="8.5" width="265.5" height="193" rx="2.5" fill="none" stroke="url(#goldFoil)" stroke-width="0.85"/>
      <rect x="25.2" y="10.7" width="261.1" height="188.6" rx="1.6" fill="none" stroke="${p.inner}" stroke-width="0.28" opacity="0.45"/>`;
  } else if (design === "prism") {
    body = `
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#auroraTL)"/>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#auroraBR)"/>
      <polygon points="0,0 102,0 52,32 0,88" fill="url(#waveSoft)"/>
      <polygon points="0,0 74,0 38,24 0,66" fill="url(#waveBright)"/>
      <polygon points="0,0 44,0 24,18 0,44" fill="${p.frame}"/>
      <polygon points="44,0 74,0 38,24 24,18" fill="${p.vibrant}" opacity="0.85"/>
      <polygon points="0,44 24,18 38,24 0,66" fill="${mainMid}" opacity="0.88"/>
      ${opts.showSecurity ? `<polygon points="0,0 74,0 38,24 0,66" fill="url(#typoWeaveLight)"/><polygon points="0,0 44,0 24,18 0,44" fill="url(#typoWeaveCross)"/>` : ""}
      <polyline points="0,72 42,27 80,0" fill="none" stroke="url(#goldFoil)" stroke-width="1.45"/>
      <polygon points="297,0 226,0 264,22 297,52" fill="url(#waveSoft)"/>
      <polygon points="297,0 246,0 274,18 297,40" fill="url(#waveBright)" opacity="0.8"/>
      <polygon points="297,0 268,0 297,24" fill="${p.frame}" opacity="0.9"/>
      ${opts.showSecurity ? `<polygon points="297,0 246,0 274,18 297,40" fill="url(#typoWeaveLight)"/>` : ""}
      <polyline points="239,0 270,21 297,45" fill="none" stroke="url(#goldFoil)" stroke-width="1.15"/>
      <polygon points="297,210 232,210 268,186 297,150" fill="url(#waveSoft)"/>
      <polygon points="297,210 248,210 276,190 297,162" fill="url(#waveBright)"/>
      <polygon points="297,210 266,210 297,178" fill="${p.frame}"/>
      ${opts.showSecurity ? `<polygon points="297,210 248,210 276,190 297,162" fill="url(#typoWeaveLight)"/>` : ""}
      <polyline points="242,210 272,188 297,156" fill="none" stroke="url(#goldFoil)" stroke-width="1.4"/>
      <polygon points="0,210 56,210 24,192 0,168" fill="url(#waveBright)" opacity="0.65"/>
      ${opts.showSecurity ? `<polygon points="0,210 56,210 24,192 0,168" fill="url(#typoWeaveLight)"/>` : ""}
      <polyline points="0,163 28,190 62,210" fill="none" stroke="url(#goldFoil)" stroke-width="1.1"/>
      <polygon points="16,9 281,9 288,16 288,194 281,201 16,201 9,194 9,16" fill="none" stroke="url(#goldFoil)" stroke-width="0.95"/>
      <polygon points="18,11.5 279,11.5 285.5,18 285.5,192 279,198.5 18,198.5 11.5,192 11.5,18" fill="none" stroke="${p.inner}" stroke-width="0.32" opacity="0.5"/>`;
  } else if (design === "heritage") {
    body = `
      <rect x="0" y="0" width="${W}" height="${H}" fill="${p.glow}" opacity="0.35"/>
      <rect x="5.5" y="5.5" width="286" height="199" fill="none" stroke="url(#waveMain)" stroke-width="2.8"/>
      <rect x="9.5" y="9.5" width="278" height="191" fill="${opts.showSecurity ? "url(#typoWeaveInk)" : "none"}" stroke="${p.inner}" stroke-width="0.45"/>
      <rect x="14.5" y="14.5" width="268" height="181" fill="none" stroke="url(#goldFoil)" stroke-width="1.1"/>
      <rect x="16.8" y="16.8" width="263.4" height="176.4" fill="none" stroke="${p.frame}" stroke-width="0.32" opacity="0.55"/>
      <path d="M108,5.5 L189,5.5 L181,14.5 L116,14.5 Z" fill="url(#waveMain)"/>
      ${opts.showSecurity ? `<path d="M108,5.5 L189,5.5 L181,14.5 L116,14.5 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <path d="M112,5.5 L185,5.5 L179,12.5 L118,12.5 Z" fill="none" stroke="${p.goldLight}" stroke-width="0.45" opacity="0.9"/>
      <path d="M112,204.5 L185,204.5 L178,195.5 L119,195.5 Z" fill="url(#waveMain)"/>
      ${corners.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="6.2" fill="${p.bg}" stroke="url(#goldFoil)" stroke-width="0.95"/><circle cx="${cx}" cy="${cy}" r="4.1" fill="url(#waveMain)"/><path d="M${cx},${cy - 2.3} L${cx + 2.3},${cy} L${cx},${cy + 2.3} L${cx - 2.3},${cy} Z" fill="${p.goldLight}"/>`).join("")}`;
  } else if (design === "arch") {
    body = `
      <path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill="url(#waveMain)"/>
      <path d="M0,26 Q148.5,6 297,26 L297,34 Q148.5,14 0,34 Z" fill="url(#waveBright)" opacity="0.6"/>
      ${opts.showSecurity ? `<path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill="url(#typoWeaveLight)"/><path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill="url(#typoWeaveCross)"/>` : ""}
      <path d="M0,31 Q148.5,11 297,31" fill="none" stroke="url(#goldFoil)" stroke-width="1.65"/>
      <path d="M0,210 L297,210 L297,194 Q148.5,204 0,194 Z" fill="url(#waveMain)"/>
      ${opts.showSecurity ? `<path d="M0,210 L297,210 L297,194 Q148.5,204 0,194 Z" fill="url(#typoWeaveLight)"/>` : ""}
      <path d="M0,193.5 Q148.5,203.5 297,193.5" fill="none" stroke="url(#goldFoil)" stroke-width="1.35"/>
      <rect x="8.5" y="14" width="280" height="182" rx="4" fill="none" stroke="url(#goldFoil)" stroke-width="0.85"/>
      <line x1="12.5" y1="36" x2="12.5" y2="188" stroke="${p.vibrant}" stroke-width="0.55" opacity="0.55"/>
      <line x1="284.5" y1="36" x2="284.5" y2="188" stroke="${p.vibrant}" stroke-width="0.55" opacity="0.55"/>
      <path d="M133,24 A15.5,15.5 0 0,1 164,24" fill="none" stroke="${p.goldLight}" stroke-width="0.95" opacity="0.9"/>
      <circle cx="12.5" cy="112" r="1.4" fill="${p.accent}"/>
      <circle cx="284.5" cy="112" r="1.4" fill="${p.accent}"/>`;
  } else {
    body = `
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#spotGrad)"/>
      <rect x="11" y="11" width="275" height="188" rx="3" fill="none" stroke="${p.inner}" stroke-width="0.35" opacity="0.32"/>
      <path d="M7.5,38 L7.5,7.5 L38,7.5" fill="none" stroke="url(#waveMain)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M11.5,33 L11.5,11.5 L33,11.5" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M259,7.5 L289.5,7.5 L289.5,38" fill="none" stroke="url(#waveMain)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M264,11.5 L285.5,11.5 L285.5,33" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7.5,172 L7.5,202.5 L38,202.5" fill="none" stroke="url(#waveMain)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M11.5,177 L11.5,198.5 L33,198.5" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M259,202.5 L289.5,202.5 L289.5,172" fill="none" stroke="url(#waveMain)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M264,198.5 L285.5,198.5 L285.5,177" fill="none" stroke="url(#goldFoil)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="118.5" y="6" width="60" height="2.6" rx="1.3" fill="url(#trimBar)"/>
      <rect x="118.5" y="201.4" width="60" height="2.6" rx="1.3" fill="url(#trimBar)"/>
      <rect x="6" y="94" width="2.2" height="22" rx="1.1" fill="url(#waveVert)" opacity="0.85"/>
      <rect x="288.8" y="94" width="2.2" height="22" rx="1.1" fill="url(#waveVert)" opacity="0.85"/>`;
  }

  return `<svg class="frame" data-design="${design}" data-finish="${solid ? "solid" : "gradient"}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="waveMain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.frame}"/><stop offset="55%" stop-color="${mainMid}"/><stop offset="100%" stop-color="${mainEnd}"/>
      </linearGradient>
      <linearGradient id="waveVert" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.frame}"/><stop offset="52%" stop-color="${mainMid}"/><stop offset="100%" stop-color="${mainEnd}"/>
      </linearGradient>
      <linearGradient id="waveBright" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${brightStart}" stop-opacity="${solid ? "0.94" : "0.92"}"/><stop offset="55%" stop-color="${p.vibrant}" stop-opacity="${solid ? "0.86" : "0.82"}"/><stop offset="100%" stop-color="${brightEnd}" stop-opacity="${solid ? "0.8" : "0.68"}"/>
      </linearGradient>
      <linearGradient id="waveSoft" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.vibrant}" stop-opacity="${solid ? "0.14" : "0.24"}"/><stop offset="100%" stop-color="${brightEnd}" stop-opacity="${solid ? "0.06" : "0.1"}"/>
      </linearGradient>
      <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.accent}"/><stop offset="35%" stop-color="${solid ? p.accent : p.goldLight}"/><stop offset="68%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.goldLight}"/>
      </linearGradient>
      <linearGradient id="trimBar" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${p.frame}"/><stop offset="28%" stop-color="${mainMid}"/><stop offset="50%" stop-color="${solid ? p.accent : p.goldLight}"/><stop offset="72%" stop-color="${mainEnd}"/><stop offset="100%" stop-color="${p.frame}"/>
      </linearGradient>
      <linearGradient id="holoGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.goldLight}" stop-opacity="0.55"/><stop offset="22%" stop-color="${p.highlight}" stop-opacity="0.45"/><stop offset="48%" stop-color="#ffffff" stop-opacity="0.72"/><stop offset="72%" stop-color="${p.vibrant}" stop-opacity="0.45"/><stop offset="100%" stop-color="${p.accent}" stop-opacity="0.58"/>
      </linearGradient>
      <radialGradient id="auroraTL" cx="12%" cy="14%" r="48%"><stop offset="0%" stop-color="${p.highlight}" stop-opacity="${solid ? "0.05" : "0.17"}"/><stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
      <radialGradient id="auroraBR" cx="88%" cy="88%" r="46%"><stop offset="0%" stop-color="${p.vibrant}" stop-opacity="${solid ? "0.05" : "0.14"}"/><stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
      <radialGradient id="centerHalo" cx="50%" cy="22%" r="38%"><stop offset="0%" stop-color="${p.glow}" stop-opacity="${solid ? "0.65" : "0.92"}"/><stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
      <radialGradient id="spotGrad" cx="50%" cy="18%" r="48%"><stop offset="0%" stop-color="${p.highlight}" stop-opacity="${solid ? "0.06" : "0.17"}"/><stop offset="60%" stop-color="${p.glow}" stop-opacity="0.45"/><stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
      <pattern id="typoWeaveLight" width="46" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <text x="0" y="4.2" font-family="Prompt, Sarabun, sans-serif" font-size="2.55" font-weight="600" letter-spacing="0.32" fill="#ffffff" fill-opacity="0.16">RIETC · UPSKILLRESKILL · RIETC ·</text>
        <text x="-11" y="9.2" font-family="Prompt, Sarabun, sans-serif" font-size="2.2" font-weight="500" letter-spacing="0.18" fill="${p.goldLight}" fill-opacity="0.22">${cleanIssuer} · ${cleanIssuer}</text>
        <text x="8" y="13.2" font-family="Prompt, Sarabun, sans-serif" font-size="2.1" font-weight="600" letter-spacing="0.4" fill="#ffffff" fill-opacity="0.13">UPSKILLRESKILL·RIETC · RIETC ·</text>
      </pattern>
      <pattern id="typoWeaveCross" width="40" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
        <text x="0" y="4.5" font-family="Prompt, Sarabun, sans-serif" font-size="2.15" font-weight="600" letter-spacing="0.38" fill="#ffffff" fill-opacity="0.11">RIETC · UPSKILLRESKILL · RIETC</text>
        <text x="-8" y="10.2" font-family="Prompt, Sarabun, sans-serif" font-size="1.95" font-weight="500" letter-spacing="0.2" fill="${p.goldLight}" fill-opacity="0.15">${cleanIssuer} · RIETC</text>
      </pattern>
      <pattern id="typoWeaveInk" width="52" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
        <text x="0" y="5" font-family="Prompt, Sarabun, sans-serif" font-size="2.4" font-weight="600" letter-spacing="0.26" fill="${p.frame}" fill-opacity="0.065">${cleanIssuer} · RIETC</text>
        <text x="12" y="11.5" font-family="Prompt, Sarabun, sans-serif" font-size="2.1" font-weight="600" letter-spacing="0.45" fill="${p.accent}" fill-opacity="0.085">UPSKILLRESKILL·RIETC · RIETC</text>
      </pattern>
      <pattern id="typoPaper" width="58" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
        <text x="0" y="6.5" font-family="Prompt, Sarabun, sans-serif" font-size="2.2" font-weight="500" letter-spacing="0.35" fill="${p.frame}" fill-opacity="0.026">UPSKILLRESKILL·RIETC · ${cleanIssuer}</text>
        <text x="-14" y="14.5" font-family="Prompt, Sarabun, sans-serif" font-size="2.0" font-weight="600" letter-spacing="0.42" fill="${p.accent}" fill-opacity="0.03">RIETC · ${cleanIssuer} · RIETC</text>
      </pattern>
      <path id="typoArc1" d="${outerTextArc}"/>
      <path id="typoArc2" d="${innerTextArc}"/>
      <path id="typoWave" d="${sineTextPath}"/>
      <path id="microTop" d="${design === "ribbon" ? "M 26.8,12.2 L 284,12.2" : "M 18,11.6 L 279,11.6"}"/>
      <path id="microLine" d="${design === "ribbon" ? "M 26.8,196 L 284,196" : "M 18,197.2 L 279,197.2"}"/>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="${p.bg}"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#centerHalo)"/>
    ${securityBg}
    ${body}
    ${securityFg}
  </svg>`;
}

function emblem(p: CertificatePalette) {
  return `<svg class="emblem" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${rosette(20, 20, 19, { lobes: 16, rings: 5, amp: 0.1, stroke: p.frame, width: 0.3, opacity: 0.9 })}
    <circle cx="20" cy="20" r="12.5" fill="${p.bg}" stroke="${p.accent}" stroke-width=".7"/>
    ${rosette(20, 20, 10, { lobes: 8, rings: 4, amp: 0.22, stroke: p.accent, width: 0.35, opacity: 0.95 })}
    <circle cx="20" cy="20" r="2.2" fill="${p.frame}"/>
  </svg>`;
}

export function buildCertificateHtml(c: CertificateView, a: CertificateAssets): string {
  const { design, palette: p } = parseCertificateTemplateKey(c.template);
  const isTest = c.documentType === "development_test";
  const left = c.documentType === "development_test" && c.textAlign === "left";
  const isLeftPillar = design === "ribbon";
  const isHeritage = design === "heritage";
  const resolvedSigners: CertificateSignerView[] =
    a.signers !== undefined
      ? a.signers
          .filter((s) => !!s.signatureUrl?.trim() && !!s.name?.trim())
          .slice(0, MAX_COURSE_SIGNERS)
      : a.signatureDataUrl && c.signerName.trim()
        ? [{ name: c.signerName.trim(), title: c.signerTitle, signatureUrl: a.signatureDataUrl }]
        : [];
  const signerCount = resolvedSigners.length;
  const issuer = c.display.issuer_name.trim();
  const achievement = c.approvedTransfer && c.documentType !== "development_test" && c.achievement ? c.achievement : certificateAchievement(c.documentType);
  const summaryEn = certificateSummaryEn(c.documentType, c.issuedAt);
  const recipientNameEn =
    c.recipientNameEn?.trim() && c.recipientNameEn.trim().toLowerCase() !== c.recipientName.trim().toLowerCase()
      ? c.recipientNameEn.trim()
      : null;
  const nameSize = fit(c.recipientName, [[26, 33], [34, 29], [44, 25]], 21);
  const courseText = formatCertificateCourseTitle(c.courseTitle);
  const courseSize = fit(courseText, [[50, 16.5], [70, 14.5], [95, 12.8]], 11.4);
  const titleSize = 30;
  const year = String(Number(c.issuedAt.toLocaleDateString("en-US", { year: "numeric", timeZone: "Asia/Bangkok" })) + 543);
  const detail = isTest
    ? "เอกสารสำหรับทดสอบระบบ ไม่มีเวลาเรียนจริง"
    : `จำนวนชั่วโมงการอบรม ${thaiDigits(formatStudyDurationTh(c.studySec))}`;

  const renderSignerBlock = (s: CertificateSignerView, extraClass = "") =>
    `<div class="sign${extraClass ? ` ${extraClass}` : ""}"><img class="sig" src="${s.signatureUrl}" alt=""><div class="line"></div><div class="n">(${esc(s.name)})</div><div class="r">${s.title?.trim() ? esc(s.title.trim()) : "ผู้ลงนาม"}</div></div>`;

  const bottomHtml =
    signerCount === 2
      ? `<div class="bottom bottom-multi bottom-2">
          <div class="qr qr-compact"><img src="${a.qrDataUrl}" alt=""><div class="t"><b>สแกนตรวจสอบ</b><span class="code">${esc(c.code)}</span></div></div>
          ${renderSignerBlock(resolvedSigners[0]!, "sign-multi")}
          <div class="seal-slot">${seal(p, thaiDigits(year), isTest)}</div>
          ${renderSignerBlock(resolvedSigners[1]!, "sign-multi")}
        </div>`
      : signerCount >= 3
        ? `<div class="bottom bottom-multi bottom-3">
            <div class="qr qr-stacked"><img src="${a.qrDataUrl}" alt=""><div class="t"><b>สแกนตรวจสอบ</b><span class="code">${esc(c.code)}</span></div></div>
            <div class="seal-slot seal-slot-sm">${seal(p, thaiDigits(year), isTest)}</div>
            ${resolvedSigners.map((s) => renderSignerBlock(s, "sign-triple")).join("")}
          </div>`
        : `<div class="bottom">
            <div class="qr"><img src="${a.qrDataUrl}" alt=""><div class="t"><b>สแกนเพื่อตรวจสอบ · Verify</b>รหัสเอกสาร<br><span class="code">${esc(c.code)}</span></div></div>
            ${seal(p, thaiDigits(year), isTest)}
            ${signerCount === 1
              ? renderSignerBlock(resolvedSigners[0]!)
              : `<div class="attest"><b>รับรองด้วยลายมือชื่อดิจิทัล</b>เอกสารฉบับนี้ออกผ่านระบบ ${esc(BRAND)}<br>ลงนามอิเล็กทรอนิกส์ด้วย Ed25519<br>Verified Digital Credential</div>`}
          </div>`;

  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><style>
    ${a.fontCss}
    @page { size: A4 landscape; margin: 0 }
    * { box-sizing: border-box }
    body { margin: 0; font-family: "Sarabun", sans-serif; color: ${p.ink}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { width: 297mm; height: 210mm; position: relative; overflow: hidden; background: ${p.bg}; }
    .bgimg { position: absolute; inset: 0; background-size: cover; background-position: center; opacity: .12; }
    .frame { position: absolute; inset: 0; width: 297mm; height: 210mm; }
    .watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-24deg); font-weight: 700; white-space: nowrap; color: #b91c1c; opacity: .13; font-size: 24pt; letter-spacing: .08em; }
    .test-badge { position: absolute; top: 15.5mm; right: 17mm; border: 2px dashed #b91c1c; background: rgba(254,242,242,.96); color: #b91c1c; padding: 4px 14px; font-weight: 700; font-size: 11pt; border-radius: 6px; text-align: center; line-height: 1.25; z-index: 10; }
    .test-badge span { font-size: 7.5pt; font-weight: 400; }

    .brand { position: absolute; left: ${isLeftPillar ? "27mm" : isHeritage ? "23mm" : "17mm"}; top: ${isHeritage ? "19mm" : "15mm"}; display: flex; align-items: center; gap: 2mm; padding: 1.1mm 3.2mm 1.1mm 2mm; border-radius: 999px; background: rgba(255,255,255,.95); border: .3mm solid color-mix(in srgb, ${p.inner} 35%, transparent); box-shadow: 0 1mm 3mm rgba(15,23,42,.08); font: 600 7pt Prompt, sans-serif; color: ${p.frame}; }
    .brand img { width: 7.5mm; height: 7.5mm }
    .serial-pill { position: absolute; right: ${isHeritage ? "23mm" : "17mm"}; top: ${isHeritage ? "19.2mm" : "15.5mm"}; padding: 1.2mm 3.4mm; border: .35mm solid ${p.accent}; border-radius: 999px; background: rgba(255,255,255,.95); box-shadow: 0 1mm 3mm rgba(15,23,42,.07); font: 600 6.8pt ui-monospace, "SFMono-Regular", Menlo, monospace; letter-spacing: .06em; color: ${p.title}; }
    .security-mark { position: absolute; left: 18mm; right: 18mm; top: 49%; transform: rotate(-18deg); text-align: center; font: 600 10pt Prompt, sans-serif; letter-spacing: .18em; opacity: .05; white-space: nowrap }
    .content { position: absolute; left: ${isLeftPillar ? "34mm" : "26mm"}; right: ${isLeftPillar ? "18mm" : "26mm"}; top: 12.5mm; bottom: 58.5mm; display: flex; flex-direction: column; justify-content: center; align-items: ${left ? "flex-start" : "center"}; text-align: ${left ? "left" : "center"}; }
    .emblem-wrap { padding: 1.2mm; border-radius: 999px; border: .45mm solid ${p.accent}; background: #fff; box-shadow: 0 1.4mm 4mm color-mix(in srgb, ${p.inner} 18%, transparent); }
    .emblem { width: 16.5mm; height: 16.5mm; display: block; object-fit: contain; }
    .issuer { margin-top: 1.3mm; font-family: "Prompt", sans-serif; font-weight: 600; font-size: 12.6pt; line-height: 1.15; color: ${p.ink}; }
    .issuer-en { font-family: "Prompt", sans-serif; font-weight: 500; font-size: 5.9pt; letter-spacing: .26em; text-transform: uppercase; color: ${p.muted}; margin-top: .3mm; }
    h1 { font-family: "Prompt", sans-serif; font-weight: 600; font-size: ${titleSize}pt; line-height: 1.08; color: ${p.title}; margin: 2mm 0 0; letter-spacing: .03em; }
    .present { font-family: "Prompt", sans-serif; font-weight: 500; font-size: 11.6pt; color: ${p.ink}; margin-top: .5mm; line-height: 1.22; }
    .name { font-family: "Prompt", sans-serif; font-weight: 600; font-size: ${nameSize}pt; line-height: 1.18; color: ${p.title}; margin-top: 1mm; max-width: 100%; overflow-wrap: anywhere; }
    .name-en { font-family: "Prompt", sans-serif; font-weight: 500; font-size: 8.8pt; letter-spacing: .12em; text-transform: uppercase; color: ${p.muted}; margin-top: .25mm; }
    .divider { display: block; margin-top: .9mm; }
    .course-band { margin-top: 1.3mm; padding: 1.3mm 6mm; border-radius: 3mm; background: linear-gradient(90deg, transparent, ${p.glow} 10%, ${p.glow} 90%, transparent); border-top: .25mm solid color-mix(in srgb, ${p.vibrant} 36%, transparent); border-bottom: .25mm solid color-mix(in srgb, ${p.accent} 44%, transparent); max-width: 100%; width: 100%; }
    .achieve { font-family: "Prompt", sans-serif; font-weight: 500; font-size: 10.6pt; color: ${p.ink}; line-height: 1.24; max-width: 100%; overflow-wrap: anywhere; }
    .course { font-family: "Prompt", sans-serif; font-weight: 600; font-size: ${courseSize}pt; line-height: 1.26; color: ${p.title}; margin-top: .35mm; max-width: 100%; overflow-wrap: anywhere; }
    .detail { font-size: 10pt; color: ${p.muted}; margin-top: 1mm; }
    .blessing { font-family: "Prompt", sans-serif; font-weight: 400; font-size: 9.6pt; color: ${p.ink}; margin-top: .65mm; line-height: 1.24; }
    .given { font-family: "Prompt", sans-serif; font-weight: 500; font-size: 10.2pt; color: ${p.ink}; margin-top: .85mm; }
    .summary-en { font-family: "Prompt", sans-serif; font-size: 6.6pt; letter-spacing: .08em; color: ${p.muted}; margin-top: .25mm; }
    .expiry { font-size: 8.2pt; color: ${p.muted}; margin-top: .2mm; }

    .bottom { position: absolute; left: ${isLeftPillar ? "30mm" : "22mm"}; right: 21mm; bottom: 20.5mm; height: 35mm; }
    .qr { position: absolute; left: 0; bottom: 0; display: flex; align-items: flex-end; gap: 3mm; padding: 1.6mm 2.4mm; border-radius: 2.5mm; background: rgba(255,255,255,.95); border: .28mm solid color-mix(in srgb, ${p.inner} 24%, transparent); }
    .qr img { width: 23mm; height: 23mm; display: block; border: .3mm solid color-mix(in srgb, ${p.accent} 65%, transparent); border-radius: 1.8mm; padding: .8mm; background: #fff; }
    .qr .t { font-size: 7.5pt; color: ${p.muted}; line-height: 1.4; }
    .qr .t b { display: block; font-family: "Prompt", sans-serif; font-weight: 600; font-size: 8pt; color: ${p.title}; }
    .code { font-family: ui-monospace, "SFMono-Regular", Menlo, monospace; font-size: 8.2pt; color: ${p.ink}; letter-spacing: .03em; }
    .seal { position: absolute; left: 50%; bottom: -3.6mm; width: 33mm; height: 35.4mm; transform: translateX(-50%); }
    .sign { position: absolute; right: 0; bottom: 0; width: 72mm; text-align: center; }
    .sign .sig { display: block; height: 14mm; max-width: 58mm; margin: 0 auto -1mm; object-fit: contain; }
    .sign .line { height: .4mm; background: linear-gradient(90deg, ${p.vibrant}, ${p.accent}, ${p.vibrant}); opacity: .9; margin-bottom: 1.6mm; border-radius: 1mm; }
    .sign .n { font-family: "Prompt", sans-serif; font-weight: 600; font-size: 11.2pt; color: ${p.ink}; line-height: 1.25; }
    .sign .r { font-size: 8.4pt; color: ${p.muted}; margin-top: .35mm; line-height: 1.32; }

    .bottom-multi { display: flex; align-items: flex-end; justify-content: space-between; gap: 4.5mm; }
    .bottom-multi .qr, .bottom-multi .sign, .bottom-multi .seal { position: static; transform: none; }
    .bottom-multi .qr-compact { flex: 0 0 53mm; gap: 2.2mm; padding: 1.4mm 2mm; }
    .bottom-multi .qr-compact img { width: 19.5mm; height: 19.5mm; }
    .bottom-multi .qr-compact .t { font-size: 6.8pt; line-height: 1.35; }
    .bottom-multi .qr-compact .code { font-size: 6.2pt; overflow-wrap: anywhere; }
    .bottom-multi .qr-stacked { flex: 0 0 33mm; flex-direction: column; align-items: center; text-align: center; gap: 1mm; padding: 1.4mm; }
    .bottom-multi .qr-stacked img { width: 18.5mm; height: 18.5mm; }
    .bottom-multi .qr-stacked .t { font-size: 6.3pt; line-height: 1.25; }
    .bottom-multi .qr-stacked .code { font-size: 5.4pt; overflow-wrap: anywhere; }
    .bottom-multi .seal-slot { flex: 0 0 29mm; display: flex; justify-content: center; margin-bottom: -3mm; }
    .bottom-multi .seal-slot .seal { width: 29mm; height: 31.2mm; }
    .bottom-multi .seal-slot-sm { flex: 0 0 24.5mm; margin-bottom: -2.4mm; }
    .bottom-multi .seal-slot-sm .seal { width: 24.5mm; height: 26.3mm; }
    .bottom-multi .sign-multi { flex: 1 1 0; width: auto; min-width: 0; }
    .bottom-multi .sign-multi .sig { height: 13mm; max-width: 52mm; }
    .bottom-multi .sign-multi .n { font-size: 10.2pt; }
    .bottom-multi .sign-multi .r { font-size: 8pt; min-height: 2.65em; }
    .bottom-multi .sign-triple { flex: 1 1 0; width: auto; min-width: 0; }
    .bottom-multi .sign-triple .sig { height: 12mm; max-width: 44mm; }
    .bottom-multi .sign-triple .n { font-size: 9pt; }
    .bottom-multi .sign-triple .r { font-size: 7.3pt; min-height: 2.65em; }

    .attest { position: absolute; right: 0; bottom: 0; width: 70mm; text-align: right; font-size: 7.8pt; line-height: 1.48; color: ${p.muted}; padding: 1.6mm 2.6mm; border-radius: 2.5mm; background: rgba(255,255,255,.92); border: .25mm solid color-mix(in srgb, ${p.inner} 20%, transparent); }
    .attest b { display: block; font-family: "Prompt", sans-serif; font-weight: 600; font-size: 8.4pt; color: ${p.title}; }
    .foot { position: absolute; left: ${isLeftPillar ? "30mm" : "22mm"}; right: 22mm; bottom: 14.5mm; text-align: center; font-size: 6.5pt; color: ${p.muted}; letter-spacing: .02em; }
    .foot .digest { font-family: ui-monospace, "SFMono-Regular", Menlo, monospace; color: ${p.title}; }
  </style></head><body><div class="page">
    ${a.backgroundDataUrl ? `<div class="bgimg" style="background-image: url('${a.backgroundDataUrl}')"></div>` : ""}
    ${frame(design, p, { code: c.code, visualDigest: c.visualDigest, issuer, showSecurity: !isTest })}
    ${isTest ? "" : `    <div class="security-mark">${esc(BRAND)} · ${esc(c.code)} · ${esc(c.visualDigest)}</div>
    <div class="brand">${a.brandDataUrl ? `<img src="${a.brandDataUrl}" alt="">` : ""}${esc(BRAND)}</div>
    <div class="serial-pill">NO. ${esc(c.code)}</div>`}
    ${isTest ? `<div class="watermark">TEST / DEVELOPMENT · สำหรับทดสอบระบบเท่านั้น · มิใช่การสำเร็จการศึกษาจริง</div>` : ""}
    ${isTest ? `<div class="test-badge">TEST / DEVELOPMENT<br><span>สำหรับทดสอบระบบเท่านั้น · มิใช่การสำเร็จการศึกษาจริง</span></div>` : ""}
    <div class="content">
      <div class="emblem-wrap">${a.emblemDataUrl ? `<img class="emblem" src="${a.emblemDataUrl}" alt="">` : emblem(p)}</div>
      <div class="issuer">${esc(issuer)}</div>
      ${issuer === DEFAULT_ISSUER_TH ? `<div class="issuer-en">${DEFAULT_ISSUER_EN}</div>` : ""}
      <h1>${CERTIFICATE_TITLE}</h1>
      <div class="present">${CERTIFICATE_INTRO}</div>
      <div class="name">${esc(c.recipientName)}</div>
      ${recipientNameEn ? `<div class="name-en">${esc(recipientNameEn)}</div>` : ""}
      ${divider(p, 148)}
      <div class="course-band">
        <div class="achieve">${esc(achievement)}</div>
        <div class="course">${esc(courseText)}</div>
      </div>
      <div class="detail">${esc(detail)}</div>
      ${isTest ? "" : `<div class="blessing">${CERTIFICATE_BLESSING}</div>`}
      <div class="given">ให้ไว้ ณ วันที่ ${esc(formalThaiDate(c.issuedAt))}</div>
      <div class="summary-en">${esc(summaryEn)}</div>
      ${c.expiresAt ? `<div class="expiry">มีผลถึงวันที่ ${esc(formalThaiDate(c.expiresAt))}</div>` : ""}
    </div>
    ${bottomHtml}
    <div class="foot">${isTest ? `<b style="color:#b91c1c">[TEST / DEVELOPMENT]</b> · ` : ""}เอกสารต้นฉบับดิจิทัล ลงนามด้วย Ed25519 · ตรวจสอบที่ ${esc(a.verifyUrl.replace(/^https?:\/\//, ""))} · ลายนิ้วมือภาพ <span class="digest">${esc(c.visualDigest || "-")}</span></div>
  </div></body></html>`;
}
