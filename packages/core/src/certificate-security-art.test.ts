import { describe, expect, it } from "vitest";
import {
  CERTIFICATE_COLOR_KEYS,
  CERTIFICATE_DESIGN_KEYS,
  buildCryptoFingerprintGlyph,
  buildSecurityMandala,
  buildSecurityMicroText,
  buildSecurityWaveRibbon,
  encodeCertificateTemplateKey,
  isValidCertificateTemplateKey,
  parseCertificateTemplateKey,
} from "./certificate-patterns.ts";

describe("certificate anti-counterfeiting geometry & 6×12 design/color matrix", () => {
  it("validates and round-trips all 6 designs × 12 colour palettes (solid + gradient)", () => {
    expect(CERTIFICATE_DESIGN_KEYS.length).toBe(6);
    expect(CERTIFICATE_COLOR_KEYS.length).toBe(12);
    for (const d of CERTIFICATE_DESIGN_KEYS) {
      for (const c of CERTIFICATE_COLOR_KEYS) {
        const key = encodeCertificateTemplateKey(d, c);
        expect(key).toMatch(/^[a-z0-9_]+$/);
        expect(key.length).toBeLessThanOrEqual(40);
        expect(isValidCertificateTemplateKey(key)).toBe(true);
        const parsed = parseCertificateTemplateKey(key);
        expect(parsed.design).toBe(d);
        expect(parsed.color).toBe(c);
      }
    }
    expect(parseCertificateTemplateKey("heritage__navy_solid").palette.solid).toBe(true);
    expect(parseCertificateTemplateKey("wave__sapphire").palette.solid).toBeFalsy();
  });

  it("derives deterministic unique security mandalas and cryptographic glyphs per document code", () => {
    const m1 = buildSecurityMandala(148.5, 96, "CERT-2026-AAAA-BBBB-CCCC");
    const m2 = buildSecurityMandala(148.5, 96, "CERT-2026-DDDD-EEEE-FFFF");
    expect(m1.outerLace).toMatch(/^M[0-9.,ML Z-]+$/);
    expect(m1.midGold).not.toBe(m2.midGold);

    const g1 = buildCryptoFingerprintGlyph(0, 0, 5, "CERT-2026-AAAA-BBBB-CCCC");
    const g2 = buildCryptoFingerprintGlyph(0, 0, 5, "CERT-2026-DDDD-EEEE-FFFF");
    expect(g1.polygon).not.toBe(g2.polygon);
    expect(g1.rays).toContain("M");

    const wave = buildSecurityWaveRibbon(30, 267, 146);
    expect(wave.split("M").length - 1).toBe(5);

    const micro = buildSecurityMicroText("CERT-2026-AAAA-BBBB-CCCC", "ab12-cd34");
    expect(micro).toContain("CERT-2026-AAAA-BBBB-CCCC");
    expect(micro).toContain("ED25519 AUTHENTIC");
  });
});
