import styles from "./landing.module.css";

/**
 * Full-bleed cartoon nature backdrop for the Hero:
 * cheerful sun with rotating rays, drifting fluffy clouds, tiny soaring birds,
 * layered sky-teal & emerald mountains, lush foreground hills, and cute stylized trees.
 */
export function HeroCartoonScenery() {
  return (
    <div className={styles.scenery} aria-hidden="true">
      {/* Upper sky layer: glowing sun + drifting clouds + little birds */}
      <svg
        className={styles.skySvg}
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <defs>
          <radialGradient id="heroSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE566" stopOpacity="0.82" />
            <stop offset="48%" stopColor="#FFD43B" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFD43B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="heroSunCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF38A" />
            <stop offset="55%" stopColor="#FFD43B" />
            <stop offset="100%" stopColor="#FFA91E" />
          </linearGradient>
          <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="80%" stopColor="#F2FBFF" />
            <stop offset="100%" stopColor="#D6F2FF" />
          </linearGradient>
        </defs>

        {/* Soft decorative sky sparkles */}
        <g className={styles.skySparkles}>
          <circle cx="150" cy="84" r="4" fill="#FFFFFF" opacity="0.85" />
          <circle cx="520" cy="54" r="3" fill="#FFF3B0" opacity="0.9" />
          <circle cx="965" cy="76" r="4" fill="#FFFFFF" opacity="0.85" />
          <path d="M845 62 L849 71 L858 75 L849 79 L845 88 L841 79 L832 75 L841 71 Z" fill="#FFF7C2" opacity="0.9" />
          <path d="M276 112 L279 119 L286 122 L279 125 L276 132 L273 125 L266 122 L273 119 Z" fill="#FFFFFF" opacity="0.85" />
        </g>

        {/* Cheerful Cartoon Sun in open sky between headline and certificate card */}
        <g transform="translate(715, 102) scale(0.92)">
          <circle r="134" fill="url(#heroSunGlow)" className={styles.sunHalo} />
          <g className={styles.sunRays}>
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x="-7"
                y="-92"
                width="14"
                height="26"
                rx="7"
                fill="#FFE066"
                opacity="0.95"
                transform={`rotate(${i * 30})`}
              />
            ))}
          </g>
          <circle r="54" fill="url(#heroSunCore)" stroke="#FFF7C2" strokeWidth="4" />
          {/* Cute warm sun face */}
          <ellipse cx="-21" cy="6" rx="7" ry="4.5" fill="#FF8C42" opacity="0.52" />
          <ellipse cx="21" cy="6" rx="7" ry="4.5" fill="#FF8C42" opacity="0.52" />
          <circle cx="-15" cy="-5" r="4.2" fill="#8C4A08" />
          <circle cx="-13.6" cy="-6.4" r="1.4" fill="#FFFFFF" />
          <circle cx="15" cy="-5" r="4.2" fill="#8C4A08" />
          <circle cx="16.4" cy="-6.4" r="1.4" fill="#FFFFFF" />
          <path d="M-9 7 Q0 16 9 7" stroke="#8C4A08" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </g>

        {/* Puffy Cloud 1 (left-center sky, clear of college pill) */}
        <g className={styles.cloudSlow} transform="translate(420, 48) scale(0.86)">
          <path
            d="M28 56 H144 C158 56 168 46 168 34 C168 23 159 14 148 13 C144 -2 128 -12 110 -12 C94 -12 81 -3 75 9 C70 6 64 4 57 4 C42 4 30 15 29 29 C16 30 6 39 6 50 C6 54 15 56 28 56 Z"
            fill="url(#cloudGrad)"
          />
          <path d="M36 46 Q88 53 146 46" stroke="#C5ECFF" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
        </g>

        {/* Puffy Cloud 2 (right sky corner) */}
        <g className={styles.cloudMid} transform="translate(1225, 42) scale(0.84)">
          <path
            d="M26 52 H138 C151 52 161 42 161 31 C161 20 152 12 141 11 C136 -3 121 -12 104 -12 C89 -12 76 -4 70 8 C64 5 57 4 50 4 C36 4 25 14 24 27 C12 28 4 36 4 46 C4 50 13 52 26 52 Z"
            fill="url(#cloudGrad)"
            opacity="0.94"
          />
        </g>

        {/* Puffy Cloud 3 (gentle soft puff below sun) */}
        <g className={styles.cloudFast} transform="translate(560, 182) scale(0.68)">
          <path
            d="M26 52 H138 C151 52 161 42 161 31 C161 20 152 12 141 11 C136 -3 121 -12 104 -12 C89 -12 76 -4 70 8 C64 5 57 4 50 4 C36 4 25 14 24 27 C12 28 4 36 4 46 C4 50 13 52 26 52 Z"
            fill="url(#cloudGrad)"
            opacity="0.88"
          />
        </g>

        {/* Tiny soaring cartoon birds */}
        <g className={styles.birds} stroke="#0B7285" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.58">
          <path d="M365 112 Q374 102 383 112 Q392 102 401 112" />
          <path d="M412 92 Q419 84 426 92 Q433 84 440 92" />
          <path d="M895 72 Q903 63 911 72 Q919 63 927 72" />
        </g>
      </svg>

      {/* Bottom panoramic landscape: layered mountains + rolling green hills + cartoon trees + flowers */}
      <svg
        className={styles.landscapeSvg}
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        <defs>
          <linearGradient id="mtnBack" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#65D6E8" />
            <stop offset="100%" stopColor="#3CB7CE" />
          </linearGradient>
          <linearGradient id="mtnMid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#43D39B" />
            <stop offset="100%" stopColor="#1EA87A" />
          </linearGradient>
          <linearGradient id="hillFrontA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4CE088" />
            <stop offset="100%" stopColor="#1DB96C" />
          </linearGradient>
          <linearGradient id="hillFrontB" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#70EA8E" />
            <stop offset="55%" stopColor="#2FC877" />
            <stop offset="100%" stopColor="#1BA964" />
          </linearGradient>
        </defs>

        {/* Layer 1: Distant cartoon sky-teal mountain range with cute sunlit caps */}
        <path
          className={styles.mtnBack}
          d="M-30 280 L110 132 Q145 96 180 132 L305 256 L475 112 Q515 78 555 112 L715 258 L895 104 Q938 68 980 104 L1155 245 L1295 128 Q1332 96 1370 128 L1480 245 L1480 320 L-30 320 Z"
          fill="url(#mtnBack)"
        />
        {/* Sunlit mountain cap highlights */}
        <g opacity="0.72" fill="#DFF9FF">
          <path d="M145 106 L176 138 Q160 132 148 144 Q138 134 121 138 Z" />
          <path d="M515 86 L554 124 Q535 117 520 131 Q506 119 485 125 Z" />
          <path d="M938 78 L978 118 Q958 111 942 126 Q926 113 905 119 Z" />
          <path d="M1332 102 L1365 134 Q1348 128 1335 140 Q1322 130 1304 134 Z" />
        </g>

        {/* Layer 2: Mid-distance rolling emerald hills */}
        <path
          className={styles.mtnMid}
          d="M-40 245 C120 165, 290 175, 460 225 C640 278, 820 150, 1040 185 C1210 212, 1340 165, 1480 205 L1480 320 L-40 320 Z"
          fill="url(#mtnMid)"
        />

        {/* Mid-ground cartoon pine trees cluster (left-mid & right-mid) */}
        <g className={styles.treesMid}>
          {/* Pine tree helper silhouettes */}
          <g transform="translate(260, 174) scale(0.72)">
            <rect x="-5" y="34" width="10" height="22" rx="4" fill="#8C5A44" />
            <path d="M0 -18 L24 18 H-24 Z" fill="#189C63" />
            <path d="M0 -4 L28 32 H-28 Z" fill="#148A56" />
            <path d="M0 -18 L12 18 H0 Z" fill="#3BD484" opacity="0.55" />
          </g>
          <g transform="translate(302, 184) scale(0.56)">
            <rect x="-5" y="34" width="10" height="20" rx="4" fill="#8C5A44" />
            <path d="M0 -18 L24 18 H-24 Z" fill="#23B271" />
            <path d="M0 -4 L28 32 H-28 Z" fill="#17945D" />
          </g>
          <g transform="translate(968, 166) scale(0.76)">
            <rect x="-5" y="34" width="10" height="22" rx="4" fill="#8C5A44" />
            <path d="M0 -18 L24 18 H-24 Z" fill="#189C63" />
            <path d="M0 -4 L28 32 H-28 Z" fill="#148A56" />
            <path d="M0 -18 L12 18 H0 Z" fill="#4BE090" opacity="0.5" />
          </g>
          <g transform="translate(1012, 174) scale(0.62)">
            <rect x="-5" y="34" width="10" height="20" rx="4" fill="#8C5A44" />
            <path d="M0 -18 L24 18 H-24 Z" fill="#27BE79" />
            <path d="M0 -4 L28 32 H-28 Z" fill="#1A9E63" />
          </g>
        </g>

        {/* Layer 3: Lush foreground meadow hills */}
        <path
          className={styles.hillFrontA}
          d="M-40 250 C140 205, 340 245, 560 268 C780 290, 990 212, 1230 228 C1345 236, 1415 222, 1480 236 L1480 320 L-40 320 Z"
          fill="url(#hillFrontA)"
        />
        <path
          className={styles.hillFrontB}
          d="M-40 284 C190 242, 430 278, 690 288 C940 298, 1180 242, 1480 274 L1480 320 L-40 320 Z"
          fill="url(#hillFrontB)"
        />

        {/* Cute foreground cartoon trees (fluffy round + layered pines + bushes + tiny blossoms) */}
        <g className={styles.treesFront}>
          {/* Left fluffy round cartoon tree */}
          <g transform="translate(74, 214)">
            <rect x="-6" y="18" width="12" height="36" rx="5" fill="#9A644B" />
            <path d="M0 32 L11 21" stroke="#9A644B" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="-16" cy="10" r="20" fill="#1BA35D" />
            <circle cx="16" cy="11" r="19" fill="#189554" />
            <circle cx="0" cy="-6" r="24" fill="#2DC472" />
            <circle cx="-7" cy="-12" r="11" fill="#63EA92" opacity="0.72" />
          </g>

          {/* Left companion pine tree */}
          <g transform="translate(132, 224) scale(0.84)">
            <rect x="-5" y="24" width="10" height="24" rx="4" fill="#8C5A44" />
            <path d="M0 -24 Q2 -28 4 -24 L24 8 Q26 12 22 12 H-22 Q-26 12 -24 8 Z" fill="#2BC270" />
            <path d="M0 -6 L29 26 Q31 30 26 30 H-26 Q-31 30 -29 26 Z" fill="#189B5B" />
            <path d="M0 -24 L11 10 H0 Z" fill="#7BF0A2" opacity="0.45" />
          </g>

          {/* Small center-left meadow tree */}
          <g transform="translate(556, 250) scale(0.62)">
            <rect x="-5" y="18" width="10" height="28" rx="4" fill="#9A644B" />
            <circle cx="-14" cy="10" r="17" fill="#1BA35D" />
            <circle cx="14" cy="10" r="17" fill="#189554" />
            <circle cx="0" cy="-4" r="21" fill="#35CE7B" />
            <circle cx="-6" cy="-10" r="9" fill="#79F0A1" opacity="0.7" />
          </g>

          {/* Right large fluffy tree */}
          <g transform="translate(1285, 204)">
            <rect x="-7" y="22" width="14" height="40" rx="6" fill="#9A644B" />
            <path d="M0 36 L-12 24" stroke="#9A644B" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="-20" cy="12" r="22" fill="#1AA15B" />
            <circle cx="20" cy="13" r="21" fill="#168F50" />
            <circle cx="0" cy="-8" r="27" fill="#32CB77" />
            <circle cx="-8" cy="-15" r="12" fill="#77F29E" opacity="0.72" />
          </g>

          {/* Right pine tree pair */}
          <g transform="translate(1354, 214) scale(0.92)">
            <rect x="-5" y="26" width="10" height="26" rx="4" fill="#8C5A44" />
            <path d="M0 -24 L25 10 H-25 Z" fill="#2DC574" />
            <path d="M0 -4 L30 28 H-30 Z" fill="#169658" />
            <path d="M0 -24 L12 10 H0 Z" fill="#7BF0A2" opacity="0.45" />
          </g>
          <g transform="translate(1222, 224) scale(0.68)">
            <rect x="-5" y="26" width="10" height="24" rx="4" fill="#8C5A44" />
            <path d="M0 -24 L24 10 H-24 Z" fill="#32CF7C" />
            <path d="M0 -4 L28 28 H-28 Z" fill="#1AA260" />
          </g>

          {/* Cute rounded meadow bushes */}
          <g fill="#22B86A">
            <circle cx="176" cy="264" r="14" />
            <circle cx="192" cy="268" r="11" fill="#39D482" />
            <circle cx="1172" cy="256" r="14" />
            <circle cx="1188" cy="260" r="11" fill="#39D482" />
          </g>

          {/* Tiny sunny flowers on the grass */}
          <g>
            <circle cx="222" cy="276" r="4" fill="#FFFFFF" />
            <circle cx="222" cy="276" r="2" fill="#FFD43B" />
            <circle cx="242" cy="284" r="3.5" fill="#FFE066" />
            <circle cx="628" cy="292" r="4" fill="#FFFFFF" />
            <circle cx="628" cy="292" r="2" fill="#FFD43B" />
            <circle cx="1138" cy="274" r="4" fill="#FFFFFF" />
            <circle cx="1138" cy="274" r="2" fill="#FFD43B" />
            <circle cx="1118" cy="282" r="3.5" fill="#FFE066" />
          </g>
        </g>

        {/* Seamless smooth wave edge blending into the page canvas below */}
        <path
          className={styles.canvasWave}
          d="M0 302 C280 278, 520 314, 780 304 C1040 294, 1260 278, 1440 296 L1440 322 L0 322 Z"
        />
      </svg>
    </div>
  );
}

/** Organic cartoon hill wave separating bands without harsh flat borders. */
export function HillWaveDivider({ flip = false, tone = "meadow" }: { flip?: boolean; tone?: "meadow" | "sky" }) {
  return (
    <div
      className={`${styles.waveDivider} ${flip ? styles.waveFlip : ""} ${tone === "sky" ? styles.waveSky : styles.waveMeadow}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1440 72" preserveAspectRatio="none" fill="none">
        <path
          className={styles.waveBack}
          d="M0 44 C260 8, 520 62, 820 34 C1080 10, 1280 46, 1440 26 L1440 72 L0 72 Z"
        />
        <path
          className={styles.waveFront}
          d="M0 54 C320 26, 620 68, 960 44 C1180 28, 1340 52, 1440 42 L1440 72 L0 72 Z"
        />
      </svg>
    </div>
  );
}

/** Playful cartoon sunrise over mini green hills and trees for the final CTA banner. */
export function ClosingCartoonScenery() {
  return (
    <div className={styles.closingScenery} aria-hidden="true">
      <svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" fill="none">
        <defs>
          <radialGradient id="closingSun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="65%" stopColor="#FFD43B" />
            <stop offset="100%" stopColor="#FFB020" />
          </radialGradient>
        </defs>
        {/* Warm sunrise behind hills */}
        <circle cx="1015" cy="76" r="76" fill="#FFE066" opacity="0.28" />
        <circle cx="1015" cy="76" r="42" fill="url(#closingSun)" />
        {/* Soft drifting clouds */}
        <path
          d="M110 74 H188 C198 74 206 66 206 58 C206 50 199 44 191 43 C187 33 176 26 163 26 C152 26 142 32 138 41 C134 39 129 38 124 38 C113 38 105 46 104 56 C96 57 90 63 90 70 C90 73 99 74 110 74 Z"
          fill="#FFFFFF"
          opacity="0.88"
        />
        <path
          d="M780 62 H844 C852 62 858 56 858 50 C858 44 853 39 846 38 C843 30 834 25 824 25 C815 25 807 30 804 37 C800 35 796 34 792 34 C783 34 776 40 775 48 C769 49 764 53 764 59 C764 61 771 62 780 62 Z"
          fill="#FFFFFF"
          opacity="0.78"
        />
        {/* Hills */}
        <path
          className={styles.closingHillBack}
          d="M-20 240 C160 142, 370 165, 560 205 C770 248, 960 132, 1220 180 L1220 240 Z"
          fill="#4FD99E"
        />
        <path
          className={styles.closingHillFront}
          d="M-20 240 C220 175, 480 218, 760 214 C970 210, 1100 172, 1220 194 L1220 240 Z"
          fill="#22B86A"
        />
        {/* Left & Right miniature cartoon trees */}
        <g transform="translate(92, 152) scale(0.85)">
          <rect x="-5" y="18" width="10" height="28" rx="4" fill="#9A644B" />
          <circle cx="-14" cy="10" r="17" fill="#199E59" />
          <circle cx="14" cy="11" r="16" fill="#158E4F" />
          <circle cx="0" cy="-4" r="21" fill="#36CF7E" />
          <circle cx="-6" cy="-10" r="9" fill="#7BF0A4" opacity="0.7" />
        </g>
        <g transform="translate(148, 166) scale(0.72)">
          <rect x="-5" y="22" width="10" height="22" rx="4" fill="#8C5A44" />
          <path d="M0 -20 L22 10 H-22 Z" fill="#2BC270" />
          <path d="M0 -4 L26 24 H-26 Z" fill="#179859" />
        </g>
        <g transform="translate(1088, 148) scale(0.9)">
          <rect x="-5" y="18" width="10" height="30" rx="4" fill="#9A644B" />
          <circle cx="-15" cy="10" r="18" fill="#199E59" />
          <circle cx="15" cy="11" r="17" fill="#158E4F" />
          <circle cx="0" cy="-5" r="22" fill="#36CF7E" />
          <circle cx="-6" cy="-11" r="10" fill="#7BF0A4" opacity="0.72" />
        </g>
        <g transform="translate(1144, 162) scale(0.74)">
          <rect x="-5" y="22" width="10" height="22" rx="4" fill="#8C5A44" />
          <path d="M0 -20 L22 10 H-22 Z" fill="#2BC270" />
          <path d="M0 -4 L26 24 H-26 Z" fill="#179859" />
        </g>
      </svg>
    </div>
  );
}
