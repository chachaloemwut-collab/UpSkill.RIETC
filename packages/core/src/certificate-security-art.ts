// Deterministic banknote-grade anti-counterfeiting SVG geometry for certificates.
// Pure math (client-safe, no Node IO/crypto): shared identically by React CertificatePreview
// and Playwright PDF certificate-template so every issued certificate has intricate,
// theme-harmonious intaglio guilloché, micro-text threads, holographic kinegram rays,
// and a unique visual fingerprint glyph seeded by its document code.

const r1 = (n: number) => n.toFixed(1);
const r2 = (n: number) => n.toFixed(2);

/** Deterministic 32-bit FNV-1a hash from certificate code / visual digest. */
export function hashCertificateSeed(seed: string): number {
  let h = 0x811c9dc5;
  const s = seed || "RIETC-2569";
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Generates multi-strand phase-shifted guilloché rosette path data (`d`) in SVG mm coordinates.
 * Used as fine banknote-style intaglio behind the recipient/course area so editing text
 * visibly disrupts the mathematical strand continuity.
 */
export function buildGuillocheRosettePath(
  cx: number,
  cy: number,
  radius: number,
  opts: { lobes: number; rings: number; amp: number; phaseOffset?: number; steps?: number },
): string {
  const { lobes, rings, amp, phaseOffset = 0, steps = 240 } = opts;
  const segs: string[] = [];
  for (let i = 0; i < rings; i++) {
    const phase = phaseOffset + (i / rings) * ((Math.PI * 2) / lobes);
    const pts: string[] = [];
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * Math.PI * 2;
      // Dual-harmonic spirograph wave for authentic banknote lace texture
      const wave = amp * Math.sin(lobes * (t + phase)) + amp * 0.28 * Math.cos(lobes * 2 * t - phase);
      const rr = radius * (1 - amp + wave);
      pts.push(`${r1(cx + rr * Math.cos(t))},${r1(cy + rr * Math.sin(t))}`);
    }
    segs.push(`M${pts.join("L")}Z`);
  }
  return segs.join(" ");
}

export interface SecurityMandalaLayers {
  /** Outer intricate intaglio lace ring (theme primary) */
  outerLace: string;
  /** Mid harmonic spirograph sitting softly behind name & course (metallic gold) */
  midGold: string;
  /** Inner fine rosette anchoring the certificate body (theme accent) */
  innerCore: string;
}

/**
 * Builds a 3-layer banknote-style guilloché mandala subtly parameterized by the certificate code.
 * Changing the code rotates the harmonic phase and lobe structure deterministically.
 */
export function buildSecurityMandala(cx: number, cy: number, seed: string): SecurityMandalaLayers {
  const h = hashCertificateSeed(seed);
  const outerLobes = 24 + ((h % 3) * 4); // 24, 28, or 32
  const midLobes = 16 + (((h >>> 4) % 3) * 2); // 16, 18, or 20
  const phase = ((h >>> 8) % 360) * (Math.PI / 180);
  return {
    outerLace: buildGuillocheRosettePath(cx, cy, 56, { lobes: outerLobes, rings: 5, amp: 0.068, phaseOffset: phase, steps: 260 }),
    midGold: buildGuillocheRosettePath(cx, cy, 41, { lobes: midLobes, rings: 4, amp: 0.095, phaseOffset: -phase * 0.5, steps: 220 }),
    innerCore: buildGuillocheRosettePath(cx, cy, 24, { lobes: 12, rings: 4, amp: 0.12, phaseOffset: phase * 0.25, steps: 180 }),
  };
}

/**
 * Multi-strand braided sinusoidal banknote security weave running horizontally across the sheet.
 * Fine phase-shifted waves are extremely difficult to redraw or clone-stamp cleanly.
 */
export function buildSecurityWaveRibbon(
  x0: number,
  x1: number,
  yCenter: number,
  opts: { amp?: number; period?: number; strands?: number; phaseOffset?: number; stepMm?: number } = {},
): string {
  const { amp = 2.1, period = 16, strands = 5, phaseOffset = 0, stepMm = 1.6 } = opts;
  const len = x1 - x0;
  const count = Math.max(20, Math.ceil(len / stepMm));
  const segs: string[] = [];
  for (let k = 0; k < strands; k++) {
    const phase = phaseOffset + (k / strands) * Math.PI * 2;
    const pts: string[] = [];
    for (let s = 0; s <= count; s++) {
      const x = x0 + (s / count) * len;
      const env = Math.sin((s / count) * Math.PI); // graceful tapered amplitude at both ends
      const y = yCenter + amp * (0.45 + 0.55 * env) * Math.sin(((x - x0) / period) * Math.PI * 2 + phase);
      pts.push(`${r1(x)},${r1(y)}`);
    }
    segs.push(`M${pts.join("L")}`);
  }
  return segs.join(" ");
}

/**
 * Unique per-certificate 16-ray cryptographic geometric fingerprint glyph derived from code/digest.
 * Rendered inside a miniature holographic security seal next to the serial badge.
 */
export function buildCryptoFingerprintGlyph(cx: number, cy: number, maxR: number, seed: string): { rays: string; polygon: string; ringBits: string } {
  const h = hashCertificateSeed(seed);
  const raySegs: string[] = [];
  const polyPts: string[] = [];
  const bitSegs: string[] = [];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const bit = ((h >>> (i % 16)) & 1) === 1;
    const bit2 = ((h >>> ((i + 16) % 32)) & 1) === 1;
    const innerR = maxR * (bit ? 0.34 : 0.24);
    const outerR = maxR * (bit2 ? 0.94 : 0.68);
    const polyR = maxR * (bit ? 0.72 : 0.48);
    raySegs.push(
      `M${r2(cx + innerR * Math.cos(angle))},${r2(cy + innerR * Math.sin(angle))}L${r2(cx + outerR * Math.cos(angle))},${r2(cy + outerR * Math.sin(angle))}`,
    );
    polyPts.push(`${r2(cx + polyR * Math.cos(angle))},${r2(cy + polyR * Math.sin(angle))}`);
    if (bit !== bit2) {
      const a0 = angle - 0.11;
      const a1 = angle + 0.11;
      const ar = maxR * 1.08;
      bitSegs.push(
        `M${r2(cx + ar * Math.cos(a0))},${r2(cy + ar * Math.sin(a0))}L${r2(cx + ar * Math.cos(a1))},${r2(cy + ar * Math.sin(a1))}`,
      );
    }
  }
  return {
    rays: raySegs.join(" "),
    polygon: `M${polyPts.join("L")}Z`,
    ringBits: bitSegs.join(" "),
  };
}

/**
 * Optical diffraction kinegram lines for the iridescent holographic security foil strip.
 */
export function buildHologramKinegramPath(x: number, y: number, width: number, height: number): string {
  const segs: string[] = [];
  const cx = x + width / 2;
  const step = 2.2;
  for (let yy = y + 3; yy < y + height - 3; yy += step) {
    const wave = Math.sin((yy - y) * 0.28) * 1.6;
    segs.push(`M${r1(x + 0.6)},${r1(yy)}Q${r1(cx)},${r1(yy + wave)} ${r1(x + width - 0.6)},${r1(yy)}`);
  }
  return segs.join(" ");
}

/**
 * Continuous micro-print security thread placed along the inner perimeter frame.
 * Looks like an ornamental hairline at normal zoom; reveals crisp document metadata on zoom/print.
 */
export function buildSecurityMicroText(code: string, visualDigest?: string | null): string {
  const digest = visualDigest?.trim() ? ` · ${visualDigest.trim()}` : "";
  const unit = `UPSKILLRESKILL.RIETC · ${code.toUpperCase()}${digest} · ED25519 AUTHENTIC · `;
  return unit.repeat(9);
}

/** Smooth circular path for concentric hidden typographic rosette rings (clockwise or counter-clockwise). */
export function buildCircularTextArcPath(cx: number, cy: number, r: number, reverse = false): string {
  const d = r * 2;
  if (reverse) {
    return `M${r1(cx + r)},${r1(cy)} a${r1(r)},${r1(r)} 0 1,0 -${r1(d)},0 a${r1(r)},${r1(r)} 0 1,0 ${r1(d)},0`;
  }
  return `M${r1(cx - r)},${r1(cy)} a${r1(r)},${r1(r)} 0 1,1 ${r1(d)},0 a${r1(r)},${r1(r)} 0 1,1 -${r1(d)},0`;
}

/** Gentle sinusoidal baseline path so hidden institutional micro-lettering flows inside the security wave ribbon. */
export function buildSineTextWavePath(x0: number, x1: number, yCenter: number, amp = 1.6, period = 34): string {
  const pts: string[] = [];
  const steps = Math.max(40, Math.ceil((x1 - x0) / 2));
  for (let s = 0; s <= steps; s++) {
    const x = x0 + (s / steps) * (x1 - x0);
    const y = yCenter + amp * Math.sin(((x - x0) / period) * Math.PI * 2);
    pts.push(`${r1(x)},${r1(y)}`);
  }
  return `M${pts.join("L")}`;
}

/** Repeating interwoven institutional & platform identity phrase for latent typographic guilloché patterns. */
export function buildLatentIdentityText(issuerTh: string, repeats = 6): string {
  const clean = (issuerTh || "วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง").trim();
  return `${clean} ✦ UPSKILLRESKILL·RIETC ✦ `.repeat(repeats);
}

