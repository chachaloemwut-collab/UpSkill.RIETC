// Certificate designs & colour palettes (courses.credential_template_key).
// Supports 6 distinct structural designs × 8 vibrant colour palettes = 48 combinations,
// encoded as `<design>__<color>` (100% compatible with DB CHECK `^[a-z0-9_]+$` and legacy keys).
// Shared by the worker's PDF artwork and the web app's live preview. Client-safe (no IO).

export interface CertificatePalette {
  /** Primary deep brand tone: corner artwork, seal core, brand badge */
  frame: string;
  /** Secondary bright tone: layered gradient fills & mid-tone accents */
  inner: string;
  /** Vibrant modern luminous accent: cyan/emerald/sky/coral/rose highlights */
  vibrant: string;
  /** Bright pastel-vivid aurora highlight for translucent layers & sparkles */
  highlight: string;
  /** Metallic gold accent: foil lines, dividers, inner rule, seal rim */
  accent: string;
  /** Light champagne gold highlight for metallic foil gradients */
  goldLight: string;
  title: string;
  ink: string;
  muted: string;
  /** Clean crisp canvas base */
  bg: string;
  /** Airy modern pastel wash for header halo & course highlight band */
  glow: string;
  /** True for crisp matte solid / two-tone flat palettes (non-gradient); false for vibrant multi-stop gradients */
  solid?: boolean;
  /** Kept for legacy callers */
  ornate: boolean;
}

export const CERTIFICATE_DESIGN_KEYS = ["wave", "ribbon", "prism", "heritage", "arch", "spotlight"] as const;
export type CertificateDesignKey = (typeof CERTIFICATE_DESIGN_KEYS)[number];

export const CERTIFICATE_DESIGNS: Record<CertificateDesignKey, { nameTh: string; descTh: string; tagTh: string }> = {
  wave: {
    nameTh: "คลื่นออโรร่า",
    descTh: "คลื่นริบบิ้นโค้งไล่เฉดสี 4 มุมตัดเส้นฟอยล์ทอง ทันสมัยมีชีวิตชีวา",
    tagTh: "Modern Fluid",
  },
  ribbon: {
    nameTh: "แถบซาตินสถาบัน",
    descTh: "แถบแนวตั้งหรูหราด้านซ้ายพร้อมลวดลายเรขาคณิตและเส้นทอง สไตล์สถาบันชั้นนำ",
    tagTh: "Executive Pillar",
  },
  prism: {
    nameTh: "คริสตัลเรขาคณิต",
    descTh: "เหลี่ยมมุมคริสตัลเฉียงตัดเส้นแสงทอง โมเดิร์นคมชัดสไตล์เทคโนโลยี",
    tagTh: "Tech Geometric",
  },
  heritage: {
    nameTh: "กรอบเกียรติยศร่วมสมัย",
    descTh: "กรอบคู่เต็มใบพร้อมลายถักกิโยเช่และตราประดับมุม 4 ด้าน สง่างามเป็นทางการ",
    tagTh: "Royal Classic",
  },
  arch: {
    nameTh: "ซุ้มโค้งเกียรติยศ",
    descTh: "ซุ้มโค้งมงกุฎด้านบนโอบรับตราสถาบัน พร้อมเส้นข้างเรียวสง่า",
    tagTh: "Grand Crown",
  },
  spotlight: {
    nameTh: "มินิมอลกรอบมุม",
    descTh: "พื้นขาวโปร่งสบายตา ตัดกรอบมุมรูปตัวแอลไล่เฉดสีและประกายแสงอ่อน",
    tagTh: "Clean Studio",
  },
};

export const CERTIFICATE_COLOR_KEYS = [
  "navy_solid",
  "jade_solid",
  "maroon_solid",
  "ivory_gold",
  "sapphire",
  "emerald",
  "violet",
  "crimson",
  "sunset",
  "ocean",
  "magenta",
  "obsidian",
] as const;
export type CertificateColorKey = (typeof CERTIFICATE_COLOR_KEYS)[number];

export const CERTIFICATE_COLOR_LABELS: Record<CertificateColorKey, { nameTh: string; descTh: string; finish: "solid" | "gradient" }> = {
  navy_solid: { nameTh: "กรมท่าเข้ม ตัดทอง", descTh: "สีพื้นเรียบหรู สุขุม เป็นทางการ", finish: "solid" },
  jade_solid: { nameTh: "มรกตเข้ม ตัดทอง", descTh: "สีพื้นเรียบ อาชีวศึกษาคลาสสิก", finish: "solid" },
  maroon_solid: { nameTh: "แดงเลือดหมู ตัดทอง", descTh: "สีพื้นเรียบ ทรงเกียรติระดับสถาบัน", finish: "solid" },
  ivory_gold: { nameTh: "งาช้าง บรอนซ์ทอง", descTh: "พื้นครีมงาช้างเรียบ ตัดทองแชมเปญ", finish: "solid" },
  sapphire: { nameTh: "แซฟไฟร์ ฟ้า-ทอง", descTh: "ไล่เฉดน้ำเงินรอยัล ฟ้าสกาย ทอง", finish: "gradient" },
  emerald: { nameTh: "มรกต เทอร์ควอยซ์", descTh: "ไล่เฉดเขียวมรกต มิ้นต์ ทองอำพัน", finish: "gradient" },
  violet: { nameTh: "ครามไวโอเล็ต ออโรร่า", descTh: "ไล่เฉดม่วงคราม ฟ้าไซอัน ชมพูทอง", finish: "gradient" },
  crimson: { nameTh: "ทับทิม กุหลาบ-ทอง", descTh: "ไล่เฉดแดงทับทิม โรสคอรัล ทอง", finish: "gradient" },
  sunset: { nameTh: "ซันเซ็ต ส้ม-กรมท่า", descTh: "ไล่เฉดส้มคอรัล อำพัน กรมท่า", finish: "gradient" },
  ocean: { nameTh: "ทะเลระยอง อะควา", descTh: "ไล่เฉดฟ้าน้ำทะเล อะควา ทองสด", finish: "gradient" },
  magenta: { nameTh: "อเมทิสต์ ฟูเชีย", descTh: "ไล่เฉดม่วงอเมทิสต์ ชมพูสด ทอง", finish: "gradient" },
  obsidian: { nameTh: "กราไฟต์ ทองหรู", descTh: "ไล่เฉดเทาแกรไฟต์ ทองแชมเปญ ฟ้า", finish: "gradient" },
};

export const CERTIFICATE_COLORS: Record<CertificateColorKey, CertificatePalette> = {
  navy_solid: {
    frame: "#162d59",
    inner: "#162d59",
    vibrant: "#274782",
    highlight: "#c8962e",
    accent: "#c8962e",
    goldLight: "#e8c468",
    title: "#142952",
    ink: "#101828",
    muted: "#475467",
    bg: "#ffffff",
    glow: "#f4f6fa",
    solid: true,
    ornate: true,
  },
  jade_solid: {
    frame: "#0f4c3a",
    inner: "#0f4c3a",
    vibrant: "#1d6b53",
    highlight: "#c4922b",
    accent: "#c4922b",
    goldLight: "#e8c76b",
    title: "#0c4031",
    ink: "#101f1a",
    muted: "#475e56",
    bg: "#ffffff",
    glow: "#f2f8f5",
    solid: true,
    ornate: true,
  },
  maroon_solid: {
    frame: "#6e1423",
    inner: "#6e1423",
    vibrant: "#942135",
    highlight: "#cfa034",
    accent: "#c8952a",
    goldLight: "#ebd07a",
    title: "#5e101d",
    ink: "#1c1215",
    muted: "#5b484d",
    bg: "#ffffff",
    glow: "#fbf3f4",
    solid: true,
    ornate: true,
  },
  ivory_gold: {
    frame: "#3b2f2a",
    inner: "#3b2f2a",
    vibrant: "#7c5c32",
    highlight: "#c89b3c",
    accent: "#b58524",
    goldLight: "#e5c570",
    title: "#2f241f",
    ink: "#1f1916",
    muted: "#5d524a",
    bg: "#fdfbf4",
    glow: "#f5eee0",
    solid: true,
    ornate: true,
  },
  sapphire: {
    frame: "#143482",
    inner: "#2563eb",
    vibrant: "#06b6d4",
    highlight: "#38bdf8",
    accent: "#d49a2a",
    goldLight: "#f7d875",
    title: "#112b6e",
    ink: "#0f172a",
    muted: "#475569",
    bg: "#ffffff",
    glow: "#eff6ff",
    ornate: true,
  },
  emerald: {
    frame: "#0b5d44",
    inner: "#0d9488",
    vibrant: "#10b981",
    highlight: "#34d399",
    accent: "#d49724",
    goldLight: "#f8dc7c",
    title: "#084c38",
    ink: "#0f1f1a",
    muted: "#475e56",
    bg: "#ffffff",
    glow: "#ecfdf5",
    ornate: true,
  },
  violet: {
    frame: "#4a2a9c",
    inner: "#6366f1",
    vibrant: "#0ea5e9",
    highlight: "#ec4899",
    accent: "#d99527",
    goldLight: "#f7d774",
    title: "#351c7a",
    ink: "#15122b",
    muted: "#544e6e",
    bg: "#ffffff",
    glow: "#f3f0ff",
    ornate: true,
  },
  crimson: {
    frame: "#881337",
    inner: "#be123c",
    vibrant: "#f43f5e",
    highlight: "#fb7185",
    accent: "#d49a2a",
    goldLight: "#fde08d",
    title: "#70102d",
    ink: "#1c1216",
    muted: "#5e4a52",
    bg: "#ffffff",
    glow: "#fff1f2",
    ornate: true,
  },
  sunset: {
    frame: "#1e293b",
    inner: "#ea580c",
    vibrant: "#f59e0b",
    highlight: "#fb7185",
    accent: "#d97706",
    goldLight: "#fcd34d",
    title: "#1e293b",
    ink: "#111827",
    muted: "#4b5563",
    bg: "#ffffff",
    glow: "#fff7ed",
    ornate: false,
  },
  ocean: {
    frame: "#0c4a6e",
    inner: "#0284c7",
    vibrant: "#14b8a6",
    highlight: "#38bdf8",
    accent: "#ca8a04",
    goldLight: "#fde047",
    title: "#0a3d5c",
    ink: "#0f172a",
    muted: "#475569",
    bg: "#ffffff",
    glow: "#f0f9ff",
    ornate: true,
  },
  magenta: {
    frame: "#701a75",
    inner: "#a21caf",
    vibrant: "#ec4899",
    highlight: "#f472b6",
    accent: "#d99b26",
    goldLight: "#f8dc7c",
    title: "#581c87",
    ink: "#1c1221",
    muted: "#5b4c63",
    bg: "#ffffff",
    glow: "#fdf4ff",
    ornate: true,
  },
  obsidian: {
    frame: "#18181b",
    inner: "#334155",
    vibrant: "#0284c7",
    highlight: "#60a5fa",
    accent: "#c8962e",
    goldLight: "#f5d77f",
    title: "#0f172a",
    ink: "#111827",
    muted: "#52525b",
    bg: "#ffffff",
    glow: "#f8fafc",
    ornate: false,
  },
};

/** Legacy single-word keys kept 100% backward compatible for existing courses and snapshots. */
export const CERTIFICATE_PATTERN_KEYS = ["royal", "classic", "standard", "minimal"] as const;
export type CertificatePatternKey = (typeof CERTIFICATE_PATTERN_KEYS)[number];

export const CERTIFICATE_PATTERN_LABELS: Record<CertificatePatternKey, { nameTh: string; descTh: string }> = {
  royal: { nameTh: "คลื่นออโรร่า · แซฟไฟร์ ฟ้า-ทอง", descTh: "ลายคลื่นไล่เฉดน้ำเงิน-ฟ้าสกายตัดทอง ทันสมัยและสง่างาม" },
  classic: { nameTh: "กรอบเกียรติยศ · มรกต-ทอง", descTh: "กรอบลายกิโยเช่เขียวมรกต-เทอร์ควอยซ์ตัดทอง เป็นทางการ" },
  standard: { nameTh: "คลื่นออโรร่า · ครามไวโอเล็ต", descTh: "ลายคลื่นสีม่วงคราม-ฟ้าไซอัน-ชมพูทอง สไตล์ดิจิทัล" },
  minimal: { nameTh: "คริสตัลเรขาคณิต · ซันเซ็ต", descTh: "เส้นเฉียงเรขาคณิตน้ำเงินกรมท่าตัดส้มคอรัลและทอง" },
};

const LEGACY_MAP: Record<CertificatePatternKey, { design: CertificateDesignKey; color: CertificateColorKey }> = {
  royal: { design: "wave", color: "sapphire" },
  classic: { design: "heritage", color: "emerald" },
  standard: { design: "wave", color: "violet" },
  minimal: { design: "prism", color: "sunset" },
};

export const CERTIFICATE_PATTERNS: Record<CertificatePatternKey, CertificatePalette> = {
  standard: CERTIFICATE_COLORS.violet,
  classic: CERTIFICATE_COLORS.emerald,
  royal: CERTIFICATE_COLORS.sapphire,
  minimal: CERTIFICATE_COLORS.sunset,
};

export interface ResolvedCertificateTemplate {
  design: CertificateDesignKey;
  color: CertificateColorKey;
  palette: CertificatePalette;
}

const DESIGN_SET = new Set<string>(CERTIFICATE_DESIGN_KEYS);
const COLOR_SET = new Set<string>(CERTIFICATE_COLOR_KEYS);
const LEGACY_SET = new Set<string>(CERTIFICATE_PATTERN_KEYS);

/** Encode a design + color pair into a DB-safe `credential_template_key` (`^[a-z0-9_]+$`, <= 40 chars). */
export function encodeCertificateTemplateKey(design: CertificateDesignKey, color: CertificateColorKey): string {
  return `${design}__${color}`;
}

/** Validate either a legacy key (`standard|classic|royal|minimal`) or a `<design>__<color>` key. */
export function isValidCertificateTemplateKey(key: string): boolean {
  if (LEGACY_SET.has(key)) return true;
  const parts = key.split("__");
  return parts.length === 2 && DESIGN_SET.has(parts[0]!) && COLOR_SET.has(parts[1]!);
}

/** Resolve any stored `credential_template_key` into its structural design and colour palette. */
export function parseCertificateTemplateKey(key: string): ResolvedCertificateTemplate {
  const clean = (key || "").trim().toLowerCase();
  if (clean in LEGACY_MAP) {
    const mapped = LEGACY_MAP[clean as CertificatePatternKey];
    return { design: mapped.design, color: mapped.color, palette: CERTIFICATE_COLORS[mapped.color] };
  }
  const [d, c] = clean.split("__");
  if (d && c && DESIGN_SET.has(d) && COLOR_SET.has(c)) {
    const design = d as CertificateDesignKey;
    const color = c as CertificateColorKey;
    return { design, color, palette: CERTIFICATE_COLORS[color] };
  }
  // Default fallback preserves `standard` (`#4a2a9c`)
  return { design: "wave", color: "violet", palette: CERTIFICATE_COLORS.violet };
}

export function certificatePattern(key: string): CertificatePalette {
  return parseCertificateTemplateKey(key).palette;
}

/**
 * Every document this platform issues is a วุฒิบัตร, reading smoothly top-to-bottom in natural Thai:
 *   วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง
 *   วุฒิบัตร
 *   ฉบับนี้ให้ไว้เพื่อแสดงว่า
 *   [ชื่อผู้รับ]
 *   ได้ผ่านการอบรมออนไลน์ หลักสูตร [ชื่อหลักสูตร]
 *   จำนวนชั่วโมงการอบรม …
 *   ให้ไว้ ณ วันที่ …
 * No word repetition ("วุฒิบัตร" once) and no English tags interrupting the Thai prose.
 */
export const CERTIFICATE_TITLE = "วุฒิบัตร";
export const CERTIFICATE_INTRO = "ฉบับนี้ให้ไว้เพื่อแสดงว่า";
export const CERTIFICATE_INTRO_EN = "This certificate is proudly presented to";
/** Formal Thai ceremonial blessing printed on real issued certificates above the issue date. */
export const CERTIFICATE_BLESSING = "ขออวยพรให้ประสบความสุข ความเจริญ และความสำเร็จในวิชาชีพสืบไป";

export {
  buildCircularTextArcPath,
  buildCryptoFingerprintGlyph,
  buildGuillocheRosettePath,
  buildHologramKinegramPath,
  buildLatentIdentityText,
  buildSecurityMandala,
  buildSecurityMicroText,
  buildSecurityWaveRibbon,
  buildSineTextWavePath,
  hashCertificateSeed,
} from "./certificate-security-art.ts";

/** "ได้ผ่านการอบรมออนไลน์" for an online course, "ได้ผ่านการอบรม" for a program/cohort (may be on site). */
export const certificateAchievement = (documentType: string) => (documentType === "program" ? "ได้ผ่านการอบรม" : "ได้ผ่านการอบรมออนไลน์");

/** Secondary English subtitle kept exported for compatibility. */
export const certificateAchievementEn = (documentType: string) =>
  documentType === "program"
    ? "has successfully completed the training program"
    : "has successfully completed the online training course";

/** Small caps document category in English. */
export const certificateKicker = (type: string) => (type === "development_test" ? "Development Test" : "Certificate of Training");

/** Concise single-line English attestation placed cleanly below the Thai date so Thai prose stays uninterrupted. */
export function certificateSummaryEn(documentType: string, issuedAt: Date): string {
  const dateEn = formalEnglishDate(issuedAt);
  if (documentType === "development_test") return `Development Test · Issued on ${dateEn}`;
  if (documentType === "program") return `Certificate of Training Program · Issued on ${dateEn}`;
  return `Certificate of Training · Issued on ${dateEn}`;
}

/** Maximum number of co-signers allowed per course certificate. */
export const MAX_COURSE_SIGNERS = 3;

/** Content-addressed signature key pattern (`<sha256>.png|jpg`). */
export const SIGNATURE_KEY_RE = /^[0-9a-f]{64}\.(png|jpg)$/;

/** Stored per-course signer slot (in courses.credential_signers and certificates.signers_snapshot). */
export interface CourseSignerConfig {
  id: string;
  name: string;
  title: string | null;
  signature_key: string | null;
}

/** Renderable signer passed to the HTML preview and PDF template (only printed when name + signatureUrl exist). */
export interface CertificateSignerView {
  name: string;
  title?: string | null;
  signatureUrl: string;
}

/**
 * Safely parse a course's multi-signer JSONB list (or a certificate's signers_snapshot),
 * falling back to legacy single-signer columns when the list is absent/empty.
 */
export function parseCourseSigners(
  raw: unknown,
  legacy?: { name?: string | null; title?: string | null; signatureKey?: string | null },
): CourseSignerConfig[] {
  const out: CourseSignerConfig[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const rawId = typeof obj.id === "string" ? obj.id.trim() : "";
      const id = /^[a-zA-Z0-9_-]{1,40}$/.test(rawId) ? rawId : `signer-${out.length + 1}`;
      if (seen.has(id)) continue;
      const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 255) : "";
      const title = typeof obj.title === "string" && obj.title.trim() ? obj.title.trim().slice(0, 255) : null;
      const sigRaw = typeof obj.signature_key === "string" ? obj.signature_key.trim() : null;
      const signature_key = sigRaw && SIGNATURE_KEY_RE.test(sigRaw) ? sigRaw : null;
      if (!name && !title && !signature_key) continue;
      seen.add(id);
      out.push({ id, name, title, signature_key });
      if (out.length >= MAX_COURSE_SIGNERS) break;
    }
  }
  if (out.length === 0 && legacy) {
    const name = legacy.name?.trim().slice(0, 255) ?? "";
    const title = legacy.title?.trim().slice(0, 255) || null;
    const signature_key = legacy.signatureKey && SIGNATURE_KEY_RE.test(legacy.signatureKey) ? legacy.signatureKey : null;
    if (name || signature_key) {
      out.push({ id: "signer-1", name, title, signature_key });
    }
  }
  return out;
}

/** Format a course title with a single leading "หลักสูตร" without duplicating if already present. */
export function formatCertificateCourseTitle(courseTitle: string): string {
  const clean = courseTitle.trim();
  return clean.startsWith("หลักสูตร") ? clean : `หลักสูตร ${clean}`;
}

/**
 * Site-wide certificate layout options (system_settings key "certificate_display").
 * issuer_name: issuing body printed under the emblem (defaults to the college).
 */
export interface CertificateDisplay {
  issuer_name: string;
}

/** The college that issues every document on this platform */
export const DEFAULT_ISSUER_TH = "วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง";
export const DEFAULT_ISSUER_EN = "Rayong Industrial Estate Technical College";

export const CERTIFICATE_DISPLAY_DEFAULTS: CertificateDisplay = { issuer_name: DEFAULT_ISSUER_TH };

/** Tolerant parser for the stored JSON value (missing row or fields fall back to the defaults; unknown keys dropped). */
export function parseCertificateDisplay(value: unknown): CertificateDisplay {
  const v = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof CertificateDisplay, unknown>>;
  return {
    issuer_name: typeof v.issuer_name === "string" && v.issuer_name.trim() ? v.issuer_name.trim().slice(0, 160) : CERTIFICATE_DISPLAY_DEFAULTS.issuer_name,
  };
}

const THAI_DIGITS = "๐๑๒๓๔๕๖๗๘๙";
/** Arabic → Thai digits, the convention on formal Thai certificates. */
export const thaiDigits = (s: string) => s.replace(/[0-9]/g, (d) => THAI_DIGITS[Number(d)]!);

/** "๑๙ พฤศจิกายน พ.ศ. ๒๕๖๙" — the formal "ให้ไว้ ณ วันที่" date, Bangkok time. */
export function formalThaiDate(d: Date): string {
  const parts = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const year = get("year").replace(/[^0-9]/g, "");
  return thaiDigits(`${get("day")} ${get("month")} พ.ศ. ${year}`);
}

/** "19 November 2026" — formal international date line for bilingual certificates, Bangkok time. */
export function formalEnglishDate(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }).format(d);
}
