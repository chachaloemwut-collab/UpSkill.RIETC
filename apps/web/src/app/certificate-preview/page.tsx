"use client";

import * as React from "react";
import { Award, Check, Layers, Monitor, Palette, PenLine, Plus, RotateCcw, Search, ShieldCheck, Smartphone, Sparkles, Trash2, Upload } from "lucide-react";
import {
  CERTIFICATE_COLOR_KEYS,
  CERTIFICATE_COLOR_LABELS,
  CERTIFICATE_COLORS,
  CERTIFICATE_DESIGN_KEYS,
  CERTIFICATE_DESIGNS,
  CERTIFICATE_DISPLAY_DEFAULTS,
  MAX_COURSE_SIGNERS,
  encodeCertificateTemplateKey,
  type CertificateColorKey,
  type CertificateDesignKey,
  type CertificateSignerView,
} from "@upskill/core/certificate-patterns";
import { CertificateArtworkSvg } from "@/components/certificate/CertificateArtworkSvg";
import { CertificatePreview } from "@/components/certificate/CertificatePreview";
import { CredentialWallet, type WalletCertificateItem } from "@/components/certificate/CredentialWallet";
import { CelebrationSticker } from "@/components/emoji";
import { Badge, Button, Input, ThemeToggle } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Crisp navy fountain-pen calligraphy sample SVG data URLs for previewing 1–3 per-course signatures. */
function makeSampleSignatureSvg(pathD: string, ink = "#162b5c"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 80" fill="none"><path d="${pathD}" stroke="${ink}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE_SIGS = [
  makeSampleSignatureSvg(
    "M22 58 C34 18, 52 14, 46 44 C42 60, 58 24, 72 34 C82 40, 74 56, 88 46 C100 36, 114 26, 122 44 C128 54, 146 32, 162 42 C174 48, 192 38, 224 34 M56 62 C110 56, 174 52, 236 48",
    "#152854",
  ),
  makeSampleSignatureSvg(
    "M28 52 C42 22, 64 16, 60 48 C58 58, 76 30, 92 42 C104 52, 118 22, 134 38 C144 48, 158 34, 174 44 C188 52, 208 40, 232 36 M40 60 C98 58, 156 56, 220 52",
    "#163b4d",
  ),
  makeSampleSignatureSvg(
    "M30 48 C48 16, 58 56, 76 32 C90 14, 96 54, 116 38 C132 24, 144 52, 164 36 C180 26, 198 48, 226 38 M62 60 C118 54, 178 52, 222 54",
    "#233252",
  ),
] as const;

interface PreviewSignerDraft {
  id: string;
  name: string;
  title: string;
  signatureUrl: string;
}

const PRESET_SIGNERS: PreviewSignerDraft[] = [
  {
    id: "slot-1",
    name: "ว่าที่ร้อยตรี ดร.สมศักดิ์ วิชาการดี",
    title: "ผู้อำนวยการวิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง",
    signatureUrl: SAMPLE_SIGS[0],
  },
  {
    id: "slot-2",
    name: "นายประวิทย์ ชำนาญงาน",
    title: "ผู้รับผิดชอบหลักสูตร / วิทยากรผู้สอน",
    signatureUrl: SAMPLE_SIGS[1],
  },
  {
    id: "slot-3",
    name: "นางสาวกนกวรรณ พัฒนาทักษะ",
    title: "หัวหน้างานศูนย์บ่มเพาะและพัฒนาอาชีพ",
    signatureUrl: SAMPLE_SIGS[2],
  },
];

const CURATED_SETS: Array<{ label: string; design: CertificateDesignKey; color: CertificateColorKey }> = [
  { label: "ราชการเรียบหรู · กรอบเกียรติยศ × กรมท่าเรียบ", design: "heritage", color: "navy_solid" },
  { label: "สถาบันทรงเกียรติ · แถบซาติน × แดงเลือดหมูเรียบ", design: "ribbon", color: "maroon_solid" },
  { label: "หรูหรางาช้าง · ซุ้มโค้ง × งาช้างบรอนซ์ทอง", design: "arch", color: "ivory_gold" },
  { label: "ดิจิทัลทันสมัย · คลื่นออโรร่า × แซฟไฟร์", design: "wave", color: "sapphire" },
  { label: "อาชีวะรักษ์โลก · ซุ้มโค้ง × มรกตเข้ม", design: "arch", color: "jade_solid" },
  { label: "เทคโนโลยี · คริสตัล × ครามไวโอเล็ต", design: "prism", color: "violet" },
];

type SecurityLoupeZone = "off" | "corner" | "center" | "foil";

const LOUPE_ORIGIN: Record<Exclude<SecurityLoupeZone, "off">, { origin: string; label: string }> = {
  corner: { origin: "8% 12%", label: "ซูมลายทออักษรในขอบสี" },
  center: { origin: "50% 48%", label: "ซูมกิโยเช่+อักษรซ่อนกลางใบ" },
  foil: { origin: "97% 62%", label: "ซูมฟอยล์คิเนแกรม+ลายนิ้วมือ+ไมโครเท็กซ์" },
};

const SAMPLE_WALLET: WalletCertificateItem[] = [
  {
    code: "CERT-2026-8429-KRTG-2569",
    courseTitle: "การประดิษฐ์กระทงรักษ์โลกจากวัสดุธรรมชาติและการต่อยอดอาชีพชุมชน",
    slug: "eco-krathong-craft",
    documentType: "completion",
    template: encodeCertificateTemplateKey("arch", "jade_solid"),
    recipientName: "นายสมชาย พัฒนาวิชาชีพ",
    recipientNameEn: "MR. SOMCHAI PATTANAWICHACHEEP",
    studySec: 10800,
    issuedAt: "2026-12-28T09:00:00+07:00",
    pdfReady: true,
    signers: PRESET_SIGNERS.slice(0, 2).map(({ name, title, signatureUrl }) => ({ name, title, signatureUrl })),
  },
  {
    code: "CERT-2026-7322-DGT8-2569",
    courseTitle: "การประยุกต์ใช้เทคโนโลยีดิจิทัลในการจัดการเรียนรู้ยุคใหม่",
    slug: "digital-learning-tools",
    documentType: "completion",
    template: encodeCertificateTemplateKey("ribbon", "navy_solid"),
    recipientName: "นายสมชาย พัฒนาวิชาชีพ",
    recipientNameEn: "MR. SOMCHAI PATTANAWICHACHEEP",
    studySec: 7200,
    issuedAt: "2026-12-15T09:00:00+07:00",
    pdfReady: true,
    signers: PRESET_SIGNERS.slice(0, 1).map(({ name, title, signatureUrl }) => ({ name, title, signatureUrl })),
  },
  {
    code: "CERT-2026-5519-INDS-2569",
    courseTitle: "มาตรฐานความปลอดภัยและระบบอัตโนมัติในโรงงานอุตสาหกรรมยุค 4.0",
    slug: "industrial-safety-40",
    documentType: "completion",
    template: encodeCertificateTemplateKey("heritage", "maroon_solid"),
    recipientName: "นายสมชาย พัฒนาวิชาชีพ",
    recipientNameEn: "MR. SOMCHAI PATTANAWICHACHEEP",
    studySec: 14400,
    issuedAt: "2026-12-10T09:00:00+07:00",
    pdfReady: true,
    signers: PRESET_SIGNERS.slice(0, 2).map(({ name, title, signatureUrl }) => ({ name, title, signatureUrl })),
  },
  {
    code: "CERT-2026-TEST-DEV2-0001",
    courseTitle: "การทดสอบระบบวุฒิบัตรผู้พัฒนา (Development Verification)",
    slug: "developer-test",
    documentType: "development_test",
    template: encodeCertificateTemplateKey("spotlight", "obsidian"),
    recipientName: "ผู้พัฒนาทดสอบระบบ",
    recipientNameEn: null,
    studySec: 0,
    issuedAt: "2026-12-20T09:00:00+07:00",
    pdfReady: true,
  },
];

const SOLID_COLOR_KEYS = CERTIFICATE_COLOR_KEYS.filter((k) => CERTIFICATE_COLOR_LABELS[k].finish === "solid");
const GRADIENT_COLOR_KEYS = CERTIFICATE_COLOR_KEYS.filter((k) => CERTIFICATE_COLOR_LABELS[k].finish === "gradient");

export default function CertificateRedesignPreviewPage() {
  const [design, setDesign] = React.useState<CertificateDesignKey>("arch");
  const [color, setColor] = React.useState<CertificateColorKey>("navy_solid");
  const [loupe, setLoupe] = React.useState<SecurityLoupeZone>("off");
  const [recipientTh, setRecipientTh] = React.useState("นายสมชาย พัฒนาวิชาชีพ");
  const [recipientEn, setRecipientEn] = React.useState("MR. SOMCHAI PATTANAWICHACHEEP");
  const [courseTitle, setCourseTitle] = React.useState("การประยุกต์ใช้เทคโนโลยีดิจิทัลในการจัดการเรียนรู้ยุคใหม่");
  const [showTestMode, setShowTestMode] = React.useState(false);
  const [mobilePreview, setMobilePreview] = React.useState(false);
  const [signerDrafts, setSignerDrafts] = React.useState<PreviewSignerDraft[]>(() => PRESET_SIGNERS.slice(0, 2));
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputs = React.useRef<Record<string, HTMLInputElement | null>>({});

  const templateKey = encodeCertificateTemplateKey(design, color);
  const activePalette = CERTIFICATE_COLORS[color];
  const totalCombos = CERTIFICATE_DESIGN_KEYS.length * CERTIFICATE_COLOR_KEYS.length;

  function applySignerPreset(count: 0 | 1 | 2 | 3) {
    setUploadError(null);
    setSignerDrafts(PRESET_SIGNERS.slice(0, count).map((s) => ({ ...s })));
  }

  function handleFileUpload(slotId: string, file: File) {
    setUploadError(null);
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setUploadError("รองรับเฉพาะไฟล์ PNG (แนะนำพื้นหลังโปร่งใส) หรือ JPG");
      return;
    }
    if (file.size > 1024 * 1024) {
      setUploadError("ไฟล์ลายเซ็นต้องไม่เกิน 1 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSignerDrafts((prev) => prev.map((s) => (s.id === slotId ? { ...s, signatureUrl: reader.result as string } : s)));
      }
    };
    reader.readAsDataURL(file);
  }

  const activeSigners: CertificateSignerView[] = signerDrafts
    .filter((s) => s.name.trim() && s.signatureUrl.trim())
    .map((s) => ({ name: s.name.trim(), title: s.title.trim() || null, signatureUrl: s.signatureUrl }));

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="text-xs font-semibold text-primary">
              High-Security Certificate Studio · {CERTIFICATE_DESIGN_KEYS.length} ดีไซน์ × {CERTIFICATE_COLOR_KEYS.length} ชุดสี ({totalCombos} รูปแบบ)
            </p>
            <h1 className="text-base font-bold sm:text-lg">วุฒิบัตรลายกันปลอมระดับธนบัตร (อักษรซ่อนในลวดลาย) + คำอวยพร + หลายลายเซ็น</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobilePreview((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-semibold hover:bg-accent"
            >
              {mobilePreview ? <Monitor className="h-3.5 w-3.5" aria-hidden /> : <Smartphone className="h-3.5 w-3.5" aria-hidden />}
              {mobilePreview ? "ดูเต็มจอเดสก์ท็อป" : "จำลองจอมือถือ 390px"}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6">
        {/* 1. Interactive 6 Designs × 12 Palettes (Solid + Gradient) Live A4 Studio */}
        <section className="grid gap-6 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> {CERTIFICATE_DESIGN_KEYS.length} ดีไซน์ × {SOLID_COLOR_KEYS.length} สีพื้นเรียบ + {GRADIENT_COLOR_KEYS.length} สีไล่เฉด ({totalCombos} รูปแบบ)
              </span>
              <h2 className="mt-1 text-xl font-bold">
                พรีวิววุฒิบัตร A4 · {CERTIFICATE_DESIGNS[design].nameTh} × {CERTIFICATE_COLOR_LABELS[color].nameTh}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                เพิ่มคำอวยพรตามธรรมเนียมวุฒิบัตรไทย และซ่อนตัวอักษรชื่อวิทยาลัย+RIETC ไขว้ทอเป็นลายผ้าในแถบสี วงกิโยเช่คณิตศาสตร์ เส้นคลื่น ไมโครเท็กซ์ และแถบฟอยล์โฮโลแกรม
              </p>
            </div>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border bg-background px-3.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={showTestMode}
                onChange={(e) => setShowTestMode(e.target.checked)}
                className="h-4 w-4 accent-[hsl(var(--primary))]"
              />
              ดูตัวอย่างป้าย TEST / DEVELOPMENT
            </label>
          </div>

          {/* Security Inspection Loupe Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
              พินิจดูลวดลายกันปลอมและตัวอักษรซ่อน (2.4× Security Loupe):
            </span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="แว่นขยายตรวจลายกันปลอม">
              <button
                type="button"
                aria-pressed={loupe === "off"}
                onClick={() => setLoupe("off")}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-colors",
                  loupe === "off" ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                )}
              >
                เต็มใบ 1×
              </button>
              {(Object.entries(LOUPE_ORIGIN) as Array<[Exclude<SecurityLoupeZone, "off">, { origin: string; label: string }]>).map(([zone, cfg]) => (
                <button
                  key={zone}
                  type="button"
                  aria-pressed={loupe === zone}
                  onClick={() => setLoupe(zone)}
                  className={cn(
                    "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-colors",
                    loupe === zone ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                  )}
                >
                  <Search className="h-3 w-3" aria-hidden /> {cfg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live A4 Artwork Canvas with optional 2.4x Security Loupe Zoom */}
          <div className="overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/70 via-muted/40 to-primary/5 p-3 sm:p-6">
            <div
              className="mx-auto max-w-4xl transition-transform duration-500 ease-out"
              style={
                loupe === "off"
                  ? undefined
                  : {
                      transform: "scale(2.4)",
                      transformOrigin: LOUPE_ORIGIN[loupe].origin,
                    }
              }
            >
              <CertificatePreview
                template={templateKey}
                documentType={showTestMode ? "development_test" : "completion"}
                courseTitle={courseTitle}
                display={CERTIFICATE_DISPLAY_DEFAULTS}
                signers={activeSigners}
                record={{
                  recipientName: recipientTh || "นายสมชาย พัฒนาวิชาชีพ",
                  recipientNameEn: recipientEn,
                  studyText: "3 ชั่วโมง",
                  issuedAt: "2026-12-28T09:00:00+07:00",
                  code: showTestMode ? "CERT-2026-TEST-DEV2-0001" : "CERT-2026-8429-KRTG-2569",
                }}
              />
            </div>
          </div>

          {/* Active Anti-Counterfeiting Layers Legend */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground">5 ชั้นลายป้องกันการปลอมแปลง:</span>
            <Badge variant="outline">1. ลายทอตัวอักษรซ่อน (ชื่อวิทยาลัย+RIETC) ในแถบสีและกรอบ</Badge>
            <Badge variant="outline">2. วงกิโยเช่สไปโรกราฟ + อักษรโค้งผูกกับรหัสเอกสาร</Badge>
            <Badge variant="outline">3. เส้นคลื่นประสาน 5 เส้นพร้อมอักษรไหล</Badge>
            <Badge variant="outline">4. เส้นไมโครเท็กซ์ขอบบน-ล่าง (ED25519)</Badge>
            <Badge variant="outline">5. แถบฟอยล์โฮโลแกรมคิเนแกรม + ลายนิ้วมือ 16 แฉกเฉพาะฉบับ</Badge>
          </div>

          {/* Step 1: Pick 1 of 6 Distinct Structural Designs (Live SVG Mini-Thumbnails!) */}
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Layers className="h-4 w-4 text-primary" aria-hidden /> 1. เลือกดีไซน์โครงสร้าง ({CERTIFICATE_DESIGN_KEYS.length} รูปแบบต่างกัน)
              </h3>
              <Badge variant="outline" className="font-mono text-[11px]">{templateKey}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" role="radiogroup" aria-label="เลือกดีไซน์วุฒิบัตร">
              {CERTIFICATE_DESIGN_KEYS.map((key) => {
                const info = CERTIFICATE_DESIGNS[key];
                const active = design === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDesign(key)}
                    className={cn(
                      "group grid gap-2 rounded-xl border p-2 text-left transition-all",
                      active ? "border-primary bg-primary/8 ring-2 ring-primary/60" : "bg-background hover:border-primary/40 hover:bg-muted/40",
                    )}
                  >
                    <div className="relative aspect-[297/210] w-full overflow-hidden rounded-md border bg-white shadow-xs">
                      <CertificateArtworkSvg design={key} palette={activePalette} uid={`thumb-${key}`} showSecurityLayer={false} />
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 px-4">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: activePalette.accent }} />
                        <span className="h-1 w-10 rounded-full opacity-75" style={{ background: activePalette.title }} />
                        <span className="h-0.5 w-14 rounded-full opacity-35" style={{ background: activePalette.ink }} />
                        <span className="h-1.5 w-16 rounded-full opacity-25" style={{ background: activePalette.vibrant }} />
                      </div>
                      {active && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
                          <Check className="h-2.5 w-2.5" aria-hidden />
                        </span>
                      )}
                    </div>
                    <div className="grid gap-0.5 px-0.5">
                      <span className="text-xs font-bold leading-tight">{info.nameTh}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{info.tagTh}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Pick Color Palette — Grouped into Solid Non-Gradient (4) & Vibrant Gradient (8) */}
          <div className="grid gap-4">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Palette className="h-4 w-4 text-primary" aria-hidden /> 2. เลือกชุดสี (เปลี่ยนได้ทุกดีไซน์ · มีทั้งโทนสีพื้นเรียบและสีไล่เฉด)
            </h3>

            {/* 2A. Solid Non-Gradient Palettes */}
            <div className="grid gap-2">
              <span className="text-xs font-semibold text-muted-foreground">โทนสีพื้นเรียบหรู / ตัดทองคลาสสิก (ไม่ไล่สี · 4 ชุด)</span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="ชุดสีพื้นเรียบหรู">
                {SOLID_COLOR_KEYS.map((key) => {
                  const info = CERTIFICATE_COLOR_LABELS[key];
                  const pal = CERTIFICATE_COLORS[key];
                  const active = color === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setColor(key)}
                      className={cn(
                        "grid gap-1.5 rounded-xl border p-2.5 text-left transition-all",
                        active ? "border-primary bg-primary/8 ring-1 ring-primary" : "bg-background hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="flex h-2.5 flex-1 overflow-hidden rounded-full border border-black/10" aria-hidden>
                          <span className="flex-[3]" style={{ background: pal.frame }} />
                          <span className="flex-[1]" style={{ background: pal.accent }} />
                          <span className="flex-[1]" style={{ background: pal.bg }} />
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />}
                      </div>
                      <span className="text-xs font-bold leading-tight">{info.nameTh}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{info.descTh}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2B. Vibrant Gradient Palettes */}
            <div className="grid gap-2">
              <span className="text-xs font-semibold text-muted-foreground">โทนสีไล่เฉดสมัยใหม่ (8 ชุด)</span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="ชุดสีไล่เฉดสมัยใหม่">
                {GRADIENT_COLOR_KEYS.map((key) => {
                  const info = CERTIFICATE_COLOR_LABELS[key];
                  const pal = CERTIFICATE_COLORS[key];
                  const active = color === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setColor(key)}
                      className={cn(
                        "grid gap-1.5 rounded-xl border p-2.5 text-left transition-all",
                        active ? "border-primary bg-primary/8 ring-1 ring-primary" : "bg-background hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="block h-2.5 flex-1 rounded-full"
                          style={{ background: `linear-gradient(90deg, ${pal.frame}, ${pal.inner}, ${pal.vibrant}, ${pal.goldLight})` }}
                          aria-hidden
                        />
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />}
                      </div>
                      <span className="text-xs font-bold leading-tight">{info.nameTh}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{info.descTh}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Curated Sets */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/25 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-muted-foreground">เซตจับคู่แนะนำ:</span>
            {CURATED_SETS.map((preset) => {
              const active = design === preset.design && color === preset.color;
              return (
                <button
                  key={`${preset.design}-${preset.color}`}
                  type="button"
                  onClick={() => {
                    setDesign(preset.design);
                    setColor(preset.color);
                  }}
                  className={cn(
                    "min-h-8 rounded-full border px-3 text-[11px] font-medium transition-colors",
                    active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Per-Course Multi-Signature Interactive Studio */}
          <div className="grid gap-4 rounded-xl border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <PenLine className="h-4 w-4 text-primary" aria-hidden /> 3. จำลองการอัปโหลดหลายลายเซ็นรายหลักสูตร (1–{MAX_COURSE_SIGNERS} ลายเซ็น)
                </h3>
                <p className="text-xs text-muted-foreground">
                  สลับจำนวนลายเซ็น หรืออัปโหลดไฟล์ PNG/JPG ลายเซ็นจริงของคุณลงแต่ละช่องเพื่อดูผลบนใบวุฒิบัตรทันที
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="เลือกจำนวนลายเซ็นตัวอย่าง">
                {(
                  [
                    [0, "ไม่ใส่ลายเซ็น (Ed25519)"],
                    [1, "1 ลายเซ็น"],
                    [2, "2 ลายเซ็น"],
                    [3, "3 ลายเซ็น"],
                  ] as const
                ).map(([count, label]) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={signerDrafts.length === count}
                    onClick={() => applySignerPreset(count)}
                    className={cn(
                      "min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors",
                      signerDrafts.length === count
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background text-foreground hover:bg-muted",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {uploadError && <p className="text-xs font-medium text-destructive">{uploadError}</p>}

            {signerDrafts.length > 0 && (
              <div className="grid gap-3 md:grid-cols-3">
                {signerDrafts.map((slot, idx) => (
                  <div key={slot.id} className="grid gap-2.5 rounded-xl border bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">ผู้ลงนามคนที่ {idx + 1}</Badge>
                      <button
                        type="button"
                        onClick={() => setSignerDrafts((prev) => prev.filter((s) => s.id !== slot.id))}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`ลบผู้ลงนามคนที่ ${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex h-16 items-center justify-center rounded-lg border bg-white p-1.5">
                      {slot.signatureUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- local preview data URL
                        <img src={slot.signatureUrl} alt={`ลายเซ็นคนที่ ${idx + 1}`} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-[11px] text-muted-foreground">ยังไม่มีรูปลายเซ็น</span>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => fileInputs.current[slot.id]?.click()}>
                        <Upload className="h-3.5 w-3.5" /> อัปโหลด PNG/JPG
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="ใช้ลายเซ็นตัวอย่าง"
                        onClick={() =>
                          setSignerDrafts((prev) =>
                            prev.map((s) => (s.id === slot.id ? { ...s, signatureUrl: SAMPLE_SIGS[idx % SAMPLE_SIGS.length]! } : s)),
                          )
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <input
                      ref={(el) => {
                        fileInputs.current[slot.id] = el;
                      }}
                      type="file"
                      accept="image/png,image/jpeg"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(slot.id, f);
                        e.target.value = "";
                      }}
                    />
                    <Input
                      value={slot.name}
                      onChange={(e) => setSignerDrafts((prev) => prev.map((s) => (s.id === slot.id ? { ...s, name: e.target.value } : s)))}
                      placeholder="ชื่อ-นามสกุลผู้ลงนาม"
                      aria-label={`ชื่อผู้ลงนามคนที่ ${idx + 1}`}
                    />
                    <Input
                      value={slot.title}
                      onChange={(e) => setSignerDrafts((prev) => prev.map((s) => (s.id === slot.id ? { ...s, title: e.target.value } : s)))}
                      placeholder="ตำแหน่ง"
                      aria-label={`ตำแหน่งผู้ลงนามคนที่ ${idx + 1}`}
                    />
                  </div>
                ))}
              </div>
            )}

            {signerDrafts.length < MAX_COURSE_SIGNERS && (
              <div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSignerDrafts((prev) => [
                      ...prev,
                      {
                        id: `slot-${Date.now().toString(36)}`,
                        name: PRESET_SIGNERS[prev.length]?.name ?? `ผู้ลงนามคนที่ ${prev.length + 1}`,
                        title: PRESET_SIGNERS[prev.length]?.title ?? "ผู้ลงนามร่วม",
                        signatureUrl: SAMPLE_SIGS[prev.length % SAMPLE_SIGS.length]!,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> เพิ่มช่องผู้ลงนาม ({signerDrafts.length}/{MAX_COURSE_SIGNERS})
                </Button>
              </div>
            )}
          </div>

          {/* Live Name / Course Editor to Test Typography Fit */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-xs font-medium">
              ชื่อ-นามสกุลไทย (ลองพิมพ์ทดสอบความยาว)
              <Input value={recipientTh} onChange={(e) => setRecipientTh(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              ชื่อภาษาอังกฤษ (ลบออกได้หากต้องการภาษาไทยล้วน)
              <Input value={recipientEn} onChange={(e) => setRecipientEn(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              ชื่อหลักสูตร
              <Input value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} />
            </label>
          </div>
        </section>

        {/* 2. Interactive Learner Credential Wallet Preview (Showcasing Different Designs × Solid & Gradient Colors) */}
        <section
          className={cn(
            "mx-auto grid w-full gap-5 rounded-2xl border bg-card p-5 shadow-xs transition-all sm:p-6",
            mobilePreview && "max-w-[390px] ring-4 ring-primary/20",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Award className="h-3.5 w-3.5" aria-hidden /> ระบบกระเป๋าวุฒิบัตรผู้เรียนโฉมใหม่ (/certificates)
              </span>
              <h2 className="mt-1 text-xl font-bold">กระเป๋าวุฒิบัตรดิจิทัล (แต่ละหลักสูตรต่างดีไซน์ × ต่างสี × ลายกันปลอมเฉพาะใบ)</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                กดที่ใบวุฒิบัตรเพื่อขยายเต็มจอ · แต่ละใบมีรหัสและลายนิ้วมือเรขาคณิตเฉพาะฉบับที่ไม่ซ้ำกัน
              </p>
            </div>
            {!mobilePreview && (
              <CelebrationSticker title="รับวุฒิบัตรแล้ว!" subtitle="ตรวจ QR ได้" size={142} />
            )}
          </div>

          <CredentialWallet
            items={SAMPLE_WALLET}
            display={CERTIFICATE_DISPLAY_DEFAULTS}
            previewMode
            compactGrid={mobilePreview}
          />
        </section>
      </main>
    </div>
  );
}
