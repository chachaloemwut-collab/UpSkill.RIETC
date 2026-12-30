import {
  DEFAULT_ISSUER_TH,
  buildCircularTextArcPath,
  buildCryptoFingerprintGlyph,
  buildHologramKinegramPath,
  buildLatentIdentityText,
  buildSecurityMandala,
  buildSecurityMicroText,
  buildSecurityWaveRibbon,
  buildSineTextWavePath,
  hashCertificateSeed,
  type CertificateDesignKey,
  type CertificatePalette,
} from "@upskill/core/certificate-patterns";

const HERITAGE_CORNERS = [
  [14.5, 14.5],
  [282.5, 14.5],
  [282.5, 195.5],
  [14.5, 195.5],
] as const;

const HOLO_KINEGRAM = buildHologramKinegramPath(285.8, 56, 3.6, 70);

/**
 * Six genuinely distinct A4 landscape (297×210) SVG certificate artworks supporting BOTH
 * matte solid/two-tone palettes (`palette.solid = true`) and vibrant multi-stop gradients,
 * infused with banknote-grade latent typographic security patterns:
 *   1. Cross-hatched interwoven calligraphic brocade (`RIETC` + institution name) clipped directly
 *      inside every colored corner wave, satin pillar, crystal prism, heritage band & arch canopy
 *   2. Concentric curved typographic rosette rings intertwined with a 3-layer mathematical guilloché mandala
 *   3. 5-strand braided sinusoidal security wave with undulating hidden institutional lettering
 *   4. Top & bottom continuous micro-text perimeter security threads
 *   5. Iridescent holographic kinegram foil strip + unique 16-ray cryptographic fingerprint medallion
 */
export function CertificateArtworkSvg({
  design,
  palette: p,
  uid,
  issuerName = DEFAULT_ISSUER_TH,
  securityCode = "CERT-2026-8429-KRTG-2569",
  visualDigest,
  showSecurityLayer = true,
  className = "pointer-events-none absolute inset-0 h-full w-full",
}: {
  design: CertificateDesignKey;
  palette: CertificatePalette;
  uid: string;
  issuerName?: string;
  securityCode?: string;
  visualDigest?: string | null;
  showSecurityLayer?: boolean;
  className?: string;
}) {
  const solid = Boolean(p.solid);
  const cxCenter = design === "ribbon" ? 156 : 148.5;
  const cyCenter = 95;
  const seed = `${securityCode}:${visualDigest ?? ""}`;
  const cleanIssuer = issuerName.trim() || DEFAULT_ISSUER_TH;

  const mandala = showSecurityLayer ? buildSecurityMandala(cxCenter, cyCenter, seed) : null;
  const wavePhase = ((hashCertificateSeed(seed) >>> 12) % 360) * (Math.PI / 180);
  const secX0 = design === "ribbon" ? 31 : 22;
  const secRibbon = showSecurityLayer
    ? buildSecurityWaveRibbon(secX0, 275, 147.5, { amp: 2.0, period: 17, strands: 5, phaseOffset: wavePhase })
    : "";
  const sineTextPath = showSecurityLayer ? buildSineTextWavePath(secX0 + 4, 271, 147.5, 1.55, 34) : "";
  const outerTextArc = showSecurityLayer ? buildCircularTextArcPath(cxCenter, cyCenter, 60.5, false) : "";
  const innerTextArc = showSecurityLayer ? buildCircularTextArcPath(cxCenter, cyCenter, 44.5, true) : "";
  const glyph = showSecurityLayer ? buildCryptoFingerprintGlyph(287.6, 134, 4.4, seed) : null;
  const microText = showSecurityLayer ? buildSecurityMicroText(securityCode, visualDigest) : "";
  const latentIdentity = showSecurityLayer ? buildLatentIdentityText(cleanIssuer, 6) : "";
  const topMicroIdentity = showSecurityLayer ? buildLatentIdentityText(cleanIssuer, 8) : "";

  const mainMid = solid ? p.frame : p.inner;
  const mainEnd = solid ? p.frame : p.vibrant;
  const brightStart = solid ? p.vibrant : p.inner;
  const brightEnd = solid ? p.vibrant : p.highlight;
  const typoFont = "var(--font-prompt), var(--font-sarabun), sans-serif";

  return (
    <svg viewBox="0 0 297 210" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-wm`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.frame} />
          <stop offset="55%" stopColor={mainMid} />
          <stop offset="100%" stopColor={mainEnd} />
        </linearGradient>
        <linearGradient id={`${uid}-wv`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.frame} />
          <stop offset="52%" stopColor={mainMid} />
          <stop offset="100%" stopColor={mainEnd} />
        </linearGradient>
        <linearGradient id={`${uid}-wb`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={brightStart} stopOpacity={solid ? "0.94" : "0.92"} />
          <stop offset="55%" stopColor={p.vibrant} stopOpacity={solid ? "0.86" : "0.82"} />
          <stop offset="100%" stopColor={brightEnd} stopOpacity={solid ? "0.8" : "0.68"} />
        </linearGradient>
        <linearGradient id={`${uid}-ws`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.vibrant} stopOpacity={solid ? "0.14" : "0.24"} />
          <stop offset="100%" stopColor={brightEnd} stopOpacity={solid ? "0.06" : "0.1"} />
        </linearGradient>
        <linearGradient id={`${uid}-gf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.accent} />
          <stop offset="35%" stopColor={solid ? p.accent : p.goldLight} />
          <stop offset="68%" stopColor={p.accent} />
          <stop offset="100%" stopColor={p.goldLight} />
        </linearGradient>
        <linearGradient id={`${uid}-tb`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={p.frame} />
          <stop offset="28%" stopColor={mainMid} />
          <stop offset="50%" stopColor={solid ? p.accent : p.goldLight} />
          <stop offset="72%" stopColor={mainEnd} />
          <stop offset="100%" stopColor={p.frame} />
        </linearGradient>
        <linearGradient id={`${uid}-holo`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.goldLight} stopOpacity="0.55" />
          <stop offset="22%" stopColor={p.highlight} stopOpacity="0.45" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="72%" stopColor={p.vibrant} stopOpacity="0.45" />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0.58" />
        </linearGradient>
        <radialGradient id={`${uid}-atl`} cx="12%" cy="14%" r="48%">
          <stop offset="0%" stopColor={p.highlight} stopOpacity={solid ? "0.05" : "0.17"} />
          <stop offset="100%" stopColor={p.bg} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-abr`} cx="88%" cy="88%" r="46%">
          <stop offset="0%" stopColor={p.vibrant} stopOpacity={solid ? "0.05" : "0.14"} />
          <stop offset="100%" stopColor={p.bg} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-ch`} cx="50%" cy="22%" r="38%">
          <stop offset="0%" stopColor={p.glow} stopOpacity={solid ? "0.65" : "0.92"} />
          <stop offset="100%" stopColor={p.bg} stopOpacity="0" />
        </radialGradient>

        {/* LATENT INTERWOVEN CALLIGRAPHIC BROCADE PATTERNS (appears as rich woven fabric/intaglio at distance, reveals hidden RIETC + College name on close inspection) */}
        {showSecurityLayer && (
          <>
            {/* Light silk/gold brocade overlaid INSIDE colored waves, pillar, prisms & arch */}
            <pattern id={`${uid}-twL`} width="46" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
              <text x="0" y="4.2" fontFamily={typoFont} fontSize="2.55" fontWeight="600" letterSpacing="0.32" fill="#ffffff" fillOpacity="0.16">
                RIETC · UPSKILLRESKILL · RIETC ·
              </text>
              <text x="-11" y="9.2" fontFamily={typoFont} fontSize="2.2" fontWeight="500" letterSpacing="0.18" fill={p.goldLight} fillOpacity="0.22">
                {cleanIssuer} · {cleanIssuer}
              </text>
              <text x="8" y="13.2" fontFamily={typoFont} fontSize="2.1" fontWeight="600" letterSpacing="0.4" fill="#ffffff" fillOpacity="0.13">
                UPSKILLRESKILL·RIETC · RIETC ·
              </text>
            </pattern>
            {/* Cross-angle second weave creating true interlaced brocade texture inside colored zones */}
            <pattern id={`${uid}-twX`} width="40" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
              <text x="0" y="4.5" fontFamily={typoFont} fontSize="2.15" fontWeight="600" letterSpacing="0.38" fill="#ffffff" fillOpacity="0.11">
                RIETC · UPSKILLRESKILL · RIETC
              </text>
              <text x="-8" y="10.2" fontFamily={typoFont} fontSize="1.95" fontWeight="500" letterSpacing="0.2" fill={p.goldLight} fillOpacity="0.15">
                {cleanIssuer} · RIETC
              </text>
            </pattern>
            {/* Subtle latent ink-tinted damask pattern for heritage border band & faint background paper security texture */}
            <pattern id={`${uid}-twInk`} width="52" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
              <text x="0" y="5" fontFamily={typoFont} fontSize="2.4" fontWeight="600" letterSpacing="0.26" fill={p.frame} fillOpacity="0.065">
                {cleanIssuer} · RIETC
              </text>
              <text x="12" y="11.5" fontFamily={typoFont} fontSize="2.1" fontWeight="600" letterSpacing="0.45" fill={p.accent} fillOpacity="0.085">
                UPSKILLRESKILL·RIETC · RIETC
              </text>
            </pattern>
            <pattern id={`${uid}-twPaper`} width="58" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
              <text x="0" y="6.5" fontFamily={typoFont} fontSize="2.2" fontWeight="500" letterSpacing="0.35" fill={p.frame} fillOpacity="0.026">
                UPSKILLRESKILL·RIETC · {cleanIssuer}
              </text>
              <text x="-14" y="14.5" fontFamily={typoFont} fontSize="2.0" fontWeight="600" letterSpacing="0.42" fill={p.accent} fillOpacity="0.03">
                RIETC · {cleanIssuer} · RIETC
              </text>
            </pattern>

            <path id={`${uid}-arc1`} d={outerTextArc} />
            <path id={`${uid}-arc2`} d={innerTextArc} />
            <path id={`${uid}-waveT`} d={sineTextPath} />
            <path id={`${uid}-microB`} d={design === "ribbon" ? "M 26.8,196 L 284,196" : "M 18,197.2 L 279,197.2"} />
            <path id={`${uid}-microT`} d={design === "ribbon" ? "M 26.8,12.2 L 284,12.2" : "M 18,11.6 L 279,11.6"} />
          </>
        )}
      </defs>

      <rect x="0" y="0" width="297" height="210" fill={p.bg} />
      <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-ch)`} />

      {/* SUBTLE PAPER-LEVEL INTERWOVEN CALLIGRAPHIC SECURITY TEXTURE & MATHEMATICAL GUILLOCHÉ MANDALA */}
      {showSecurityLayer && mandala && (
        <g aria-hidden>
          {/* Faint woven damask paper mesh (invisible at glance, reveals overlapping institution/RIETC characters under close scrutiny) */}
          <rect x="12" y="12" width="273" height="186" fill={`url(#${uid}-twPaper)`} />
          {/* 3-Layer Mathematical Guilloché Spirograph Mandala */}
          <path d={mandala.outerLace} fill="none" stroke={p.frame} strokeWidth="0.17" strokeOpacity="0.1" />
          <path d={mandala.midGold} fill="none" stroke={p.accent} strokeWidth="0.16" strokeOpacity="0.15" />
          <path d={mandala.innerCore} fill="none" stroke={p.vibrant} strokeWidth="0.14" strokeOpacity="0.11" />
          {/* Concentric Curved Interwoven Typographic Rings inside the Mandala */}
          <text fontFamily={typoFont} fontSize="2.15" fontWeight="600" letterSpacing="0.48" fill={p.frame} opacity="0.085">
            <textPath href={`#${uid}-arc1`}>{latentIdentity}</textPath>
          </text>
          <text fontFamily={typoFont} fontSize="1.85" fontWeight="500" letterSpacing="0.42" fill={p.accent} opacity="0.11">
            <textPath href={`#${uid}-arc2`}>{latentIdentity}</textPath>
          </text>
          {/* 5-Strand Braided Security Wave Ribbon + Undulating Hidden Institutional Micro-Lettering */}
          <path d={secRibbon} fill="none" stroke={p.frame} strokeWidth="0.16" strokeOpacity="0.16" />
          <path d={secRibbon} fill="none" stroke={p.accent} strokeWidth="0.1" strokeOpacity="0.22" strokeDasharray="1.8 2.4" />
          <text fontFamily={typoFont} fontSize="1.45" fontWeight="600" letterSpacing="0.34" fill={p.frame} opacity="0.19">
            <textPath href={`#${uid}-waveT`}>{latentIdentity}</textPath>
          </text>
        </g>
      )}

      {design === "wave" && (
        <>
          <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-atl)`} />
          <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-abr)`} />

          <path d="M0,0 L108,0 C74,10 42,32 14,82 L0,110 Z" fill={`url(#${uid}-ws)`} />
          <path d="M0,0 L86,0 C58,12 34,34 15,72 L0,96 Z" fill={`url(#${uid}-wb)`} />
          <path d="M0,0 L64,0 C42,13 24,33 10,64 L0,82 Z" fill={`url(#${uid}-wm)`} />
          {showSecurityLayer && (
            <>
              <path d="M0,0 L86,0 C58,12 34,34 15,72 L0,96 Z" fill={`url(#${uid}-twL)`} />
              <path d="M0,0 L64,0 C42,13 24,33 10,64 L0,82 Z" fill={`url(#${uid}-twX)`} />
            </>
          )}
          <path d="M0,89 C18,50 44,22 88,0" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.8" strokeLinecap="round" />

          <path d="M297,0 L214,0 C246,8 272,22 297,54 Z" fill={`url(#${uid}-ws)`} />
          <path d="M297,0 L236,0 C260,8 279,21 297,44 Z" fill={`url(#${uid}-wb)`} opacity="0.72" />
          {showSecurityLayer && <path d="M297,0 L236,0 C260,8 279,21 297,44 Z" fill={`url(#${uid}-twL)`} />}
          <path d="M228,0 C256,9 278,24 297,48" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.2" opacity="0.9" />

          <path d="M297,210 L226,210 C258,202 280,184 297,138 Z" fill={`url(#${uid}-ws)`} />
          <path d="M297,210 L244,210 C268,200 284,183 297,150 Z" fill={`url(#${uid}-wb)`} />
          <path d="M297,210 L260,210 C276,200 288,186 297,162 Z" fill={`url(#${uid}-wm)`} />
          {showSecurityLayer && (
            <>
              <path d="M297,210 L244,210 C268,200 284,183 297,150 Z" fill={`url(#${uid}-twL)`} />
              <path d="M297,210 L260,210 C276,200 288,186 297,162 Z" fill={`url(#${uid}-twX)`} />
            </>
          )}
          <path d="M297,146 C284,179 266,198 238,210" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.75" strokeLinecap="round" />

          <path d="M0,210 L62,210 C36,203 16,190 0,164 Z" fill={`url(#${uid}-ws)`} />
          <path d="M0,210 L44,210 C26,203 12,192 0,174 Z" fill={`url(#${uid}-wb)`} opacity="0.75" />
          {showSecurityLayer && <path d="M0,210 L44,210 C26,203 12,192 0,174 Z" fill={`url(#${uid}-twL)`} />}
          <path d="M0,170 C14,190 30,202 52,210" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.15" opacity="0.9" />

          <rect x="0" y="0" width="297" height="2.4" fill={`url(#${uid}-tb)`} />
          <rect x="0" y="207.6" width="297" height="2.4" fill={`url(#${uid}-tb)`} />
          <rect x="9.5" y="9.5" width="278" height="191" rx="4.5" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.9" />
          <rect x="12" y="12" width="273" height="186" rx="3.2" fill="none" stroke={p.inner} strokeWidth="0.3" opacity="0.45" />
        </>
      )}

      {design === "ribbon" && (
        <>
          <rect x="0" y="0" width="16.5" height="210" fill={`url(#${uid}-wv)`} />
          <path d="M0,0 L16.5,0 L16.5,64 L0,82 Z" fill={p.frame} opacity="0.48" />
          <path d="M0,136 L16.5,118 L16.5,210 L0,210 Z" fill={p.vibrant} opacity="0.35" />
          {showSecurityLayer && (
            <>
              <rect x="0" y="0" width="16.5" height="210" fill={`url(#${uid}-twL)`} />
              <rect x="0" y="0" width="16.5" height="210" fill={`url(#${uid}-twX)`} />
            </>
          )}
          <path d="M0,78 L16.5,60 M0,140 L16.5,122" stroke={p.goldLight} strokeWidth="0.7" opacity="0.85" />
          <rect x="16.5" y="0" width="1.8" height="210" fill={`url(#${uid}-gf)`} />
          <rect x="19.6" y="0" width="0.5" height="210" fill={p.vibrant} opacity="0.55" />

          <path d="M8.25,92 L12.8,105 L8.25,118 L3.7,105 Z" fill="none" stroke={p.goldLight} strokeWidth="0.75" opacity="0.95" />
          <path d="M8.25,97.5 L10.8,105 L8.25,112.5 L5.7,105 Z" fill={p.goldLight} opacity="0.9" />

          <path d="M297,0 L248,0 L297,36 Z" fill={`url(#${uid}-wb)`} opacity="0.78" />
          <path d="M297,0 L264,0 L297,24 Z" fill={p.frame} opacity="0.85" />
          {showSecurityLayer && <path d="M297,0 L248,0 L297,36 Z" fill={`url(#${uid}-twL)`} />}
          <line x1="244" y1="0" x2="297" y2="39" stroke={`url(#${uid}-gf)`} strokeWidth="1.2" />

          <path d="M297,210 L262,210 L297,184 Z" fill={`url(#${uid}-wb)`} opacity="0.55" />
          {showSecurityLayer && <path d="M297,210 L262,210 L297,184 Z" fill={`url(#${uid}-twL)`} />}
          <line x1="258" y1="210" x2="297" y2="181" stroke={`url(#${uid}-gf)`} strokeWidth="1" />

          <rect x="23" y="8.5" width="265.5" height="193" rx="2.5" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.85" />
          <rect x="25.2" y="10.7" width="261.1" height="188.6" rx="1.6" fill="none" stroke={p.inner} strokeWidth="0.28" opacity="0.45" />
        </>
      )}

      {design === "prism" && (
        <>
          <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-atl)`} />
          <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-abr)`} />

          <polygon points="0,0 102,0 52,32 0,88" fill={`url(#${uid}-ws)`} />
          <polygon points="0,0 74,0 38,24 0,66" fill={`url(#${uid}-wb)`} />
          <polygon points="0,0 44,0 24,18 0,44" fill={p.frame} />
          <polygon points="44,0 74,0 38,24 24,18" fill={p.vibrant} opacity="0.85" />
          <polygon points="0,44 24,18 38,24 0,66" fill={mainMid} opacity="0.88" />
          {showSecurityLayer && (
            <>
              <polygon points="0,0 74,0 38,24 0,66" fill={`url(#${uid}-twL)`} />
              <polygon points="0,0 44,0 24,18 0,44" fill={`url(#${uid}-twX)`} />
            </>
          )}
          <polyline points="0,72 42,27 80,0" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.45" />

          <polygon points="297,0 226,0 264,22 297,52" fill={`url(#${uid}-ws)`} />
          <polygon points="297,0 246,0 274,18 297,40" fill={`url(#${uid}-wb)`} opacity="0.8" />
          <polygon points="297,0 268,0 297,24" fill={p.frame} opacity="0.9" />
          {showSecurityLayer && <polygon points="297,0 246,0 274,18 297,40" fill={`url(#${uid}-twL)`} />}
          <polyline points="239,0 270,21 297,45" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.15" />

          <polygon points="297,210 232,210 268,186 297,150" fill={`url(#${uid}-ws)`} />
          <polygon points="297,210 248,210 276,190 297,162" fill={`url(#${uid}-wb)`} />
          <polygon points="297,210 266,210 297,178" fill={p.frame} />
          {showSecurityLayer && <polygon points="297,210 248,210 276,190 297,162" fill={`url(#${uid}-twL)`} />}
          <polyline points="242,210 272,188 297,156" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.4" />

          <polygon points="0,210 56,210 24,192 0,168" fill={`url(#${uid}-wb)`} opacity="0.65" />
          {showSecurityLayer && <polygon points="0,210 56,210 24,192 0,168" fill={`url(#${uid}-twL)`} />}
          <polyline points="0,163 28,190 62,210" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.1" />

          <polygon points="16,9 281,9 288,16 288,194 281,201 16,201 9,194 9,16" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.95" />
          <polygon points="18,11.5 279,11.5 285.5,18 285.5,192 279,198.5 18,198.5 11.5,192 11.5,18" fill="none" stroke={p.inner} strokeWidth="0.32" opacity="0.5" />
        </>
      )}

      {design === "heritage" && (
        <>
          <rect x="0" y="0" width="297" height="210" fill={p.glow} opacity="0.35" />
          <rect x="5.5" y="5.5" width="286" height="199" fill="none" stroke={`url(#${uid}-wm)`} strokeWidth="2.8" />
          {/* Outer ceremonial border band woven literally from overlapping institutional & RIETC lettering */}
          <rect x="9.5" y="9.5" width="278" height="191" fill={showSecurityLayer ? `url(#${uid}-twInk)` : "none"} stroke={p.inner} strokeWidth="0.45" />
          <rect x="14.5" y="14.5" width="268" height="181" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.1" />
          <rect x="16.8" y="16.8" width="263.4" height="176.4" fill="none" stroke={p.frame} strokeWidth="0.32" opacity="0.55" />

          <path d="M108,5.5 L189,5.5 L181,14.5 L116,14.5 Z" fill={`url(#${uid}-wm)`} />
          {showSecurityLayer && <path d="M108,5.5 L189,5.5 L181,14.5 L116,14.5 Z" fill={`url(#${uid}-twL)`} />}
          <path d="M112,5.5 L185,5.5 L179,12.5 L118,12.5 Z" fill="none" stroke={p.goldLight} strokeWidth="0.45" opacity="0.9" />
          <path d="M112,204.5 L185,204.5 L178,195.5 L119,195.5 Z" fill={`url(#${uid}-wm)`} />

          {HERITAGE_CORNERS.map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="6.2" fill={p.bg} stroke={`url(#${uid}-gf)`} strokeWidth="0.95" />
              <circle cx={cx} cy={cy} r="4.1" fill={`url(#${uid}-wm)`} />
              <path d={`M${cx},${cy - 2.3} L${cx + 2.3},${cy} L${cx},${cy + 2.3} L${cx - 2.3},${cy} Z`} fill={p.goldLight} />
            </g>
          ))}
        </>
      )}

      {design === "arch" && (
        <>
          <path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill={`url(#${uid}-wm)`} />
          <path d="M0,26 Q148.5,6 297,26 L297,34 Q148.5,14 0,34 Z" fill={`url(#${uid}-wb)`} opacity="0.6" />
          {showSecurityLayer && (
            <>
              <path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill={`url(#${uid}-twL)`} />
              <path d="M0,0 L297,0 L297,30 Q148.5,10 0,30 Z" fill={`url(#${uid}-twX)`} />
            </>
          )}
          <path d="M0,31 Q148.5,11 297,31" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.65" />

          <path d="M0,210 L297,210 L297,194 Q148.5,204 0,194 Z" fill={`url(#${uid}-wm)`} />
          {showSecurityLayer && <path d="M0,210 L297,210 L297,194 Q148.5,204 0,194 Z" fill={`url(#${uid}-twL)`} />}
          <path d="M0,193.5 Q148.5,203.5 297,193.5" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="1.35" />

          <rect x="8.5" y="14" width="280" height="182" rx="4" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.85" />
          <line x1="12.5" y1="36" x2="12.5" y2="188" stroke={p.vibrant} strokeWidth="0.55" opacity="0.55" />
          <line x1="284.5" y1="36" x2="284.5" y2="188" stroke={p.vibrant} strokeWidth="0.55" opacity="0.55" />

          <path d="M133,24 A15.5,15.5 0 0,1 164,24" fill="none" stroke={p.goldLight} strokeWidth="0.95" opacity="0.9" />
          <circle cx="12.5" cy="112" r="1.4" fill={p.accent} />
          <circle cx="284.5" cy="112" r="1.4" fill={p.accent} />
        </>
      )}

      {design === "spotlight" && (
        <>
          <radialGradient id={`${uid}-sp`} cx="50%" cy="18%" r="48%">
            <stop offset="0%" stopColor={p.highlight} stopOpacity={solid ? "0.06" : "0.17"} />
            <stop offset="60%" stopColor={p.glow} stopOpacity="0.45" />
            <stop offset="100%" stopColor={p.bg} stopOpacity="0" />
          </radialGradient>
          <rect x="0" y="0" width="297" height="210" fill={`url(#${uid}-sp)`} />

          <rect x="11" y="11" width="275" height="188" rx="3" fill="none" stroke={p.inner} strokeWidth="0.35" opacity="0.32" />

          <path d="M7.5,38 L7.5,7.5 L38,7.5" fill="none" stroke={`url(#${uid}-wm)`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11.5,33 L11.5,11.5 L33,11.5" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M259,7.5 L289.5,7.5 L289.5,38" fill="none" stroke={`url(#${uid}-wm)`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M264,11.5 L285.5,11.5 L285.5,33" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M7.5,172 L7.5,202.5 L38,202.5" fill="none" stroke={`url(#${uid}-wm)`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11.5,177 L11.5,198.5 L33,198.5" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M259,202.5 L289.5,202.5 L289.5,172" fill="none" stroke={`url(#${uid}-wm)`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M264,198.5 L285.5,198.5 L285.5,177" fill="none" stroke={`url(#${uid}-gf)`} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />

          <rect x="118.5" y="6" width="60" height="2.6" rx="1.3" fill={`url(#${uid}-tb)`} />
          <rect x="118.5" y="201.4" width="60" height="2.6" rx="1.3" fill={`url(#${uid}-tb)`} />

          <rect x="6" y="94" width="2.2" height="22" rx="1.1" fill={`url(#${uid}-wv)`} opacity="0.85" />
          <rect x="288.8" y="94" width="2.2" height="22" rx="1.1" fill={`url(#${uid}-wv)`} opacity="0.85" />
        </>
      )}

      {/* FOREGROUND SECURITY: Holographic Kinegram Strip, Cryptographic Fingerprint Medallion & Top/Bottom Micro-Text Threads */}
      {showSecurityLayer && glyph && (
        <g aria-hidden>
          <rect
            x="285.8"
            y="56"
            width="3.6"
            height="70"
            rx="1.8"
            fill={`url(#${uid}-holo)`}
            stroke={`url(#${uid}-gf)`}
            strokeWidth="0.35"
          />
          <path d={HOLO_KINEGRAM} fill="none" stroke={p.frame} strokeWidth="0.18" strokeOpacity="0.35" />

          <circle cx="287.6" cy="134" r="5.3" fill="#ffffff" stroke={`url(#${uid}-gf)`} strokeWidth="0.5" />
          <circle cx="287.6" cy="134" r="4.5" fill={`url(#${uid}-holo)`} opacity="0.35" />
          <path d={glyph.rays} fill="none" stroke={p.frame} strokeWidth="0.22" strokeOpacity="0.72" />
          <path d={glyph.polygon} fill={p.accent} fillOpacity="0.28" stroke={p.frame} strokeWidth="0.25" />
          <path d={glyph.ringBits} fill="none" stroke={p.vibrant} strokeWidth="0.45" strokeLinecap="round" />

          {/* Top micro-calligraphic institutional border thread (omitted on Arch where dark canopy covers top) */}
          {design !== "arch" && (
            <text fontSize="1.38" fontFamily={typoFont} letterSpacing="0.24" fill={p.frame} opacity="0.26">
              <textPath href={`#${uid}-microT`}>{topMicroIdentity}</textPath>
            </text>
          )}
          {/* Bottom continuous anti-copy micro-text thread */}
          <text
            fontSize="1.48"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            letterSpacing="0.22"
            fill={p.frame}
            opacity="0.38"
          >
            <textPath href={`#${uid}-microB`}>{microText}</textPath>
          </text>
        </g>
      )}
    </svg>
  );
}
