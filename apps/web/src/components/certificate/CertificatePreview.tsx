import { useId } from "react";
import Image from "next/image";
import {
  CERTIFICATE_BLESSING,
  CERTIFICATE_DISPLAY_DEFAULTS,
  CERTIFICATE_INTRO,
  CERTIFICATE_TITLE,
  MAX_COURSE_SIGNERS,
  certificateAchievement,
  certificateSummaryEn,
  DEFAULT_ISSUER_EN,
  DEFAULT_ISSUER_TH,
  formatCertificateCourseTitle,
  formalThaiDate,
  parseCertificateTemplateKey,
  thaiDigits,
  type CertificateDisplay,
  type CertificateSignerView,
} from "@upskill/core/certificate-patterns";
import { CertificateArtworkSvg } from "@/components/certificate/CertificateArtworkSvg";
import { cn } from "@/lib/utils";

const BRAND = "UpskillReskill.RIETC";

/** Real learner data for an issued document; omitted fields fall back to sample values (editor/landing previews). */
export interface CertificatePreviewRecord {
  recipientName: string;
  /** Optional secondary English legal name shown softly beneath the Thai name */
  recipientNameEn?: string | null;
  studyText: string;
  issuedAt: string | Date;
  expiresAt?: string | Date | null;
  code: string;
}

/**
 * Scaled-down HTML/SVG likeness of the Multi-Design × Multi-Palette PDF artwork
 * (apps/worker/src/jobs/certificate-template.ts): 6 distinct structural designs × 8 colour
 * palettes, crystal-clear top-to-bottom Thai wording (no repeated title, no English interrupting
 * mid-sentence), embossed 3D-style seal, and balanced 0/1/2/3 per-course co-signers.
 */
export function CertificatePreview({
  template,
  align,
  backgroundUrl,
  documentType,
  approvedAchievement,
  courseTitle,
  signerName,
  signerTitle,
  display = CERTIFICATE_DISPLAY_DEFAULTS,
  signatureUrl,
  signers,
  record,
  className,
}: {
  template: string;
  align?: string;
  backgroundUrl?: string | null;
  documentType: string;
  /** Kept for callers; the printed title/sentence are the fixed วุฒิบัตร wording (CERTIFICATE_TITLE) */
  documentName?: string;
  achievement?: string | null;
  approvedAchievement?: string | null;
  courseTitle: string;
  signerName?: string | null;
  signerTitle?: string | null;
  display?: CertificateDisplay;
  /** Primary signature image URL; without it no signer name is shown (same rule as the PDF) */
  signatureUrl?: string | null;
  /** Multiple per-course co-signers (1–3); supersedes single signer props when provided */
  signers?: CertificateSignerView[];
  record?: CertificatePreviewRecord;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const { design, palette: p } = parseCertificateTemplateKey(template);
  const left = documentType === "development_test" && align === "left";
  const isTest = documentType === "development_test";
  const isLeftPillar = design === "ribbon";
  const issuer = display.issuer_name.trim();
  const resolvedSigners: CertificateSignerView[] =
    signers !== undefined
      ? signers.filter((s) => !!s.signatureUrl?.trim() && !!s.name?.trim()).slice(0, MAX_COURSE_SIGNERS)
      : signatureUrl && signerName?.trim()
        ? [{ name: signerName.trim(), title: signerTitle, signatureUrl }]
        : [];
  const signerCount = resolvedSigners.length;
  const r: CertificatePreviewRecord = record ?? {
    recipientName: "นายสมชาย พัฒนาวิชาชีพ",
    recipientNameEn: "MR. SOMCHAI PATTANAWICHACHEEP",
    studyText: "2 ชั่วโมง",
    issuedAt: new Date("2026-12-28T09:00:00+07:00"),
    code: "UR-2026-XXXX-XXXX",
  };
  const recipientNameEn =
    r.recipientNameEn?.trim() && r.recipientNameEn.trim().toLowerCase() !== r.recipientName.trim().toLowerCase()
      ? r.recipientNameEn.trim()
      : null;
  const issued = new Date(r.issuedAt);
  const year = formalThaiDate(issued).split(" ").at(-1) ?? "";
  const formattedCourseTitle = formatCertificateCourseTitle(courseTitle);
  const summaryEn = certificateSummaryEn(documentType, issued);
  const prompt = "var(--font-prompt), sans-serif";
  const sealCoreA = isTest ? "#b91c1c" : p.frame;
  const sealCoreB = isTest ? "#dc2626" : p.inner;
  const qrSrc = `/api/public/verification-qr/${encodeURIComponent(/^CERT-\d{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/.test(record?.code ?? "") ? record!.code : "sample")}`;

  // Shift margins cleanly for Left Pillar (ribbon) and Royal Heritage corner medallions
  const isHeritage = design === "heritage";
  const leftInset = isLeftPillar ? "10.2cqw" : isHeritage ? "8cqw" : "7.4cqw";
  const contentLeft = isLeftPillar ? "11.5cqw" : "8.8cqw";
  const contentRight = isLeftPillar ? "6.2cqw" : "8.8cqw";
  const brandLeft = isLeftPillar ? "9.2cqw" : isHeritage ? "7.8cqw" : "5.7cqw";
  const serialRight = isHeritage ? "7.8cqw" : "5.7cqw";
  const pillTop = isHeritage ? "6.4cqw" : "5.1cqw";

  const renderSeal = (size: "lg" | "md" | "sm") => {
    const dims =
      size === "lg"
        ? { width: "11cqw", height: "11.8cqw" }
        : size === "md"
          ? { width: "9.8cqw", height: "10.6cqw" }
          : { width: "8.2cqw", height: "8.9cqw" };
    const goldId = `${uid}-sg-${size}`;
    const coreId = `${uid}-sc-${size}`;
    return (
      <svg viewBox="0 0 110 118" style={dims} aria-hidden>
        <defs>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.accent} />
            <stop offset="45%" stopColor={p.goldLight} />
            <stop offset="100%" stopColor={p.accent} />
          </linearGradient>
          <linearGradient id={coreId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sealCoreA} />
            <stop offset="100%" stopColor={sealCoreB} />
          </linearGradient>
        </defs>
        <path d="M35 73 L23 114 L38 106 L48 115 L52 77 Z" fill={`url(#${coreId})`} opacity="0.95" />
        <path d="M75 73 L87 114 L72 106 L62 115 L58 77 Z" fill={isTest ? "#991b1b" : p.vibrant} opacity="0.88" />
        <path d="M38.5 77 L30 108" stroke={`url(#${goldId})`} strokeWidth="1.2" opacity="0.95" />
        <path d="M71.5 77 L80 108" stroke={`url(#${goldId})`} strokeWidth="1.2" opacity="0.95" />
        <circle cx="55" cy="50" r="46.5" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.4" strokeDasharray="1.5 1.5" />
        <circle cx="55" cy="50" r="41.8" fill="#ffffff" stroke={`url(#${goldId})`} strokeWidth="2.2" />
        <circle cx="55" cy="50" r="30.5" fill="none" stroke={`url(#${goldId})`} strokeWidth="0.9" />
        <circle cx="55" cy="50" r="20" fill={`url(#${coreId})`} />
        <circle cx="55" cy="50" r="17.2" fill="none" stroke={`url(#${goldId})`} strokeWidth="1" />
        <path d="M47.2,46.4 l4.8,4.8 l10.2,-10.2" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <text x="55" y="60.5" textAnchor="middle" fontSize="5.4" fontWeight="600" fill="#fff" style={{ fontFamily: prompt }}>{year}</text>
      </svg>
    );
  };

  return (
    <div className={cn("@container mx-auto w-full", className)}>
      <div
        className="relative aspect-[297/210] w-full overflow-hidden rounded-lg shadow-xl ring-1 ring-black/10 print:rounded-none print:shadow-none print:ring-0"
        style={{
          background: p.bg,
          color: p.ink,
          fontFamily: "var(--font-sarabun), sans-serif",
          printColorAdjust: "exact",
        }}
      >
        <CertificateArtworkSvg
          design={design}
          palette={p}
          uid={uid}
          issuerName={issuer}
          securityCode={r.code}
          showSecurityLayer={!isTest}
        />

        {!isTest && (
          <>
            {backgroundUrl?.startsWith("https://") && (
              // eslint-disable-next-line @next/next/no-img-element -- optional course artwork
              <img src={backgroundUrl} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover opacity-[.12]" />
            )}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -rotate-[18deg] text-center opacity-[.05]" style={{ fontSize: "1.7cqw", letterSpacing: ".18em", fontFamily: prompt }}>
              {BRAND} · {r.code}
            </div>
            <div
              className="absolute flex items-center rounded-full font-semibold shadow-xs"
              style={{
                left: brandLeft,
                top: pillTop,
                fontSize: "0.84cqw",
                gap: "0.52cqw",
                padding: "0.38cqw 1.1cqw 0.38cqw 0.62cqw",
                color: p.frame,
                background: "rgba(255,255,255,0.95)",
                border: `0.1cqw solid ${p.inner}55`,
                fontFamily: prompt,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- print brand mark */}
              <img src="/favicon.svg" alt="" style={{ width: "2.5cqw", height: "2.5cqw" }} />
              {BRAND}
            </div>
            <div
              className="absolute rounded-full font-mono font-semibold shadow-xs"
              style={{
                right: serialRight,
                top: pillTop,
                fontSize: "0.8cqw",
                letterSpacing: "0.06em",
                padding: "0.4cqw 1.15cqw",
                border: `0.12cqw solid ${p.accent}`,
                background: "rgba(255,255,255,0.95)",
                color: p.title,
              }}
            >
              NO. {r.code}
            </div>
          </>
        )}

        {isTest && (
          <div className="absolute rounded-md border-2 border-dashed border-red-700 bg-red-50/95 text-center font-bold text-red-700" style={{ top: "5.2cqw", right: "5.7cqw", fontSize: "1.2cqw", padding: "0.4cqw 1.3cqw" }}>
            TEST / DEVELOPMENT
          </div>
        )}

        {/* Main Content — Clean Top-to-Bottom Thai Reading Flow with Formal Ceremonial Blessing */}
        <div
          className="absolute flex flex-col justify-center"
          style={{ left: contentLeft, right: contentRight, top: "4.6cqw", bottom: "21.6cqw", textAlign: left ? "left" : "center", alignItems: left ? "flex-start" : "center" }}
        >
          {/* 1. Issuing Institution */}
          <span
            className="rounded-full bg-white shadow-sm"
            style={{ padding: "0.42cqw", border: `0.15cqw solid ${p.accent}` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static emblem, same file the PDF embeds */}
            <img src="/brand/rietc-emblem.png" alt="" style={{ width: "5.7cqw", height: "5.7cqw", objectFit: "contain" }} />
          </span>
          <p className="font-semibold" style={{ fontSize: "1.78cqw", lineHeight: 1.18, fontFamily: prompt, marginTop: "0.44cqw", color: p.ink }}>
            {issuer}
          </p>
          {issuer === DEFAULT_ISSUER_TH && (
            <p style={{ fontSize: "0.76cqw", letterSpacing: "0.26em", textTransform: "uppercase", color: p.muted, fontFamily: prompt, marginTop: "0.08cqw" }}>
              {DEFAULT_ISSUER_EN}
            </p>
          )}

          {/* 2. Ceremonial Opening: วุฒิบัตร · ฉบับนี้ให้ไว้เพื่อแสดงว่า · [ชื่อ] */}
          <p className="font-semibold" style={{ fontSize: "3.3cqw", lineHeight: 1.1, color: p.title, fontFamily: prompt, marginTop: "0.72cqw" }}>
            {CERTIFICATE_TITLE}
          </p>
          <p className="font-medium" style={{ fontSize: "1.52cqw", marginTop: "0.2cqw", lineHeight: 1.24, color: p.ink, fontFamily: prompt }}>
            {CERTIFICATE_INTRO}
          </p>

          <p className="font-semibold" style={{ fontSize: r.recipientName.length > 30 ? "2.95cqw" : "3.6cqw", lineHeight: 1.18, color: p.title, fontFamily: prompt, marginTop: "0.38cqw" }}>
            {r.recipientName}
          </p>
          {recipientNameEn && (
            <p className="font-medium uppercase" style={{ fontSize: "1.08cqw", letterSpacing: "0.12em", color: p.muted, fontFamily: prompt, marginTop: "0.1cqw" }}>
              {recipientNameEn}
            </p>
          )}

          {/* Vibrant / Solid Gold Diamond Divider */}
          <div className="flex items-center" style={{ width: "45cqw", gap: "0.52cqw", marginTop: "0.38cqw" }} aria-hidden>
            <span className="flex-1 rounded-full" style={{ height: "0.18cqw", background: p.solid ? p.accent : `linear-gradient(90deg, transparent, ${p.inner}, ${p.accent})` }} />
            <span className="rotate-45" style={{ width: "0.48cqw", height: "0.48cqw", background: p.solid ? p.frame : p.vibrant }} />
            <span className="rotate-45" style={{ width: "0.72cqw", height: "0.72cqw", background: p.accent }} />
            <span className="rotate-45" style={{ width: "0.48cqw", height: "0.48cqw", background: p.solid ? p.frame : p.vibrant }} />
            <span className="flex-1 rounded-full" style={{ height: "0.18cqw", background: p.solid ? p.accent : `linear-gradient(90deg, ${p.accent}, ${p.inner}, transparent)` }} />
          </div>

          {/* 3. Unified Achievement & Course Clause */}
          <div
            className="rounded-xl"
            style={{
              marginTop: "0.52cqw",
              padding: "0.48cqw 2.4cqw",
              background: p.solid ? p.glow : `linear-gradient(90deg, transparent, ${p.glow} 10%, ${p.glow} 90%, transparent)`,
              borderTop: `0.09cqw solid ${p.solid ? `${p.accent}66` : `${p.vibrant}55`}`,
              borderBottom: `0.09cqw solid ${p.accent}65`,
              maxWidth: "78cqw",
            }}
          >
            <p className="font-medium" style={{ fontSize: "1.44cqw", lineHeight: 1.24, color: p.ink, fontFamily: prompt }}>
              {(!isTest && approvedAchievement) || certificateAchievement(documentType)}
            </p>
            <p className="font-semibold" style={{ fontSize: formattedCourseTitle.length > 60 ? "1.62cqw" : "1.98cqw", lineHeight: 1.3, color: p.title, fontFamily: prompt, marginTop: "0.12cqw" }}>
              {formattedCourseTitle}
            </p>
          </div>

          {/* 4. Hours, Ceremonial Blessing, Date & Clean Single English Attestation */}
          <p style={{ fontSize: "1.38cqw", color: p.muted, marginTop: "0.44cqw" }}>
            {isTest ? "เอกสารสำหรับทดสอบระบบ ไม่มีเวลาเรียนจริง" : `จำนวนชั่วโมงการอบรม ${thaiDigits(r.studyText)}`}
          </p>
          {!isTest && (
            <p style={{ fontSize: "1.34cqw", color: p.ink, marginTop: "0.26cqw", lineHeight: 1.32, fontFamily: prompt }}>
              {CERTIFICATE_BLESSING}
            </p>
          )}
          <p className="font-medium" style={{ fontSize: "1.42cqw", fontFamily: prompt, marginTop: "0.36cqw", lineHeight: 1.22, color: p.ink }}>
            ให้ไว้ ณ วันที่ {formalThaiDate(issued)}
          </p>
          <p style={{ fontSize: "0.82cqw", letterSpacing: "0.08em", color: p.muted, fontFamily: prompt, marginTop: "0.12cqw" }}>
            {summaryEn}
          </p>
          {r.expiresAt && <p style={{ fontSize: "1.08cqw", color: p.muted }}>มีผลถึงวันที่ {formalThaiDate(new Date(r.expiresAt))}</p>}
        </div>

        {/* Bottom Authority Row: adapts cleanly for 0, 1, 2, or 3 per-course signers */}
        {signerCount === 2 ? (
          <div className="absolute flex items-end justify-between" style={{ left: leftInset, right: "7.2cqw", bottom: "6.8cqw", height: "11.8cqw", gap: "1.5cqw" }}>
            <div
              className="flex shrink-0 items-end rounded-md shadow-xs"
              style={{ width: "18.2cqw", gap: "0.75cqw", padding: "0.45cqw 0.7cqw", background: "rgba(255,255,255,0.95)", border: `0.09cqw solid ${p.inner}38` }}
            >
              <span className="flex shrink-0 items-center justify-center rounded-sm bg-white" style={{ width: "6.6cqw", height: "6.6cqw", border: `0.1cqw solid ${p.accent}99`, padding: "0.22cqw" }}>
                <Image unoptimized src={qrSrc} alt="คิวอาร์โค้ดตรวจสอบวุฒิบัตร" width={384} height={384} style={{ width: "100%", height: "100%" }} />
              </span>
              <span className="min-w-0" style={{ fontSize: "0.9cqw", color: p.muted, lineHeight: 1.35 }}>
                <b className="block" style={{ color: p.title, fontFamily: prompt }}>สแกนตรวจสอบ</b>
                <span className="block break-words font-mono" style={{ fontSize: "0.74cqw", color: p.ink }}>{r.code}</span>
              </span>
            </div>

            <div className="min-w-0 flex-1 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- per-course signature */}
              <img src={resolvedSigners[0]!.signatureUrl} alt="" className="mx-auto block object-contain" style={{ height: "4.3cqw", maxWidth: "17.5cqw", marginBottom: "-0.25cqw" }} />
              <div className="rounded-full" style={{ height: "0.14cqw", background: `linear-gradient(90deg, ${p.vibrant}, ${p.accent}, ${p.vibrant})`, marginBottom: "0.52cqw" }} />
              <p className="truncate font-semibold" style={{ fontSize: "1.4cqw", fontFamily: prompt, lineHeight: 1.25 }}>({resolvedSigners[0]!.name})</p>
              <p className="line-clamp-2" style={{ fontSize: "1.06cqw", color: p.muted, lineHeight: 1.3, minHeight: "2.6em" }}>{resolvedSigners[0]!.title || "ผู้ลงนาม"}</p>
            </div>

            <div className="flex shrink-0 justify-center" style={{ marginBottom: "-1.05cqw" }}>
              {renderSeal("md")}
            </div>

            <div className="min-w-0 flex-1 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- per-course signature */}
              <img src={resolvedSigners[1]!.signatureUrl} alt="" className="mx-auto block object-contain" style={{ height: "4.3cqw", maxWidth: "17.5cqw", marginBottom: "-0.25cqw" }} />
              <div className="rounded-full" style={{ height: "0.14cqw", background: `linear-gradient(90deg, ${p.vibrant}, ${p.accent}, ${p.vibrant})`, marginBottom: "0.52cqw" }} />
              <p className="truncate font-semibold" style={{ fontSize: "1.4cqw", fontFamily: prompt, lineHeight: 1.25 }}>({resolvedSigners[1]!.name})</p>
              <p className="line-clamp-2" style={{ fontSize: "1.06cqw", color: p.muted, lineHeight: 1.3, minHeight: "2.6em" }}>{resolvedSigners[1]!.title || "ผู้ลงนาม"}</p>
            </div>
          </div>
        ) : signerCount >= 3 ? (
          <div className="absolute flex items-end justify-between" style={{ left: leftInset, right: "7.2cqw", bottom: "6.8cqw", height: "11.8cqw", gap: "1.4cqw" }}>
            <div
              className="flex shrink-0 flex-col items-center rounded-md text-center shadow-xs"
              style={{ width: "11.2cqw", gap: "0.3cqw", padding: "0.42cqw", background: "rgba(255,255,255,0.95)", border: `0.09cqw solid ${p.inner}38` }}
            >
              <span className="flex items-center justify-center rounded-sm bg-white" style={{ width: "6.2cqw", height: "6.2cqw", border: `0.1cqw solid ${p.accent}99`, padding: "0.2cqw" }}>
                <Image unoptimized src={qrSrc} alt="คิวอาร์โค้ดตรวจสอบวุฒิบัตร" width={384} height={384} style={{ width: "100%", height: "100%" }} />
              </span>
              <span className="block break-words font-mono" style={{ fontSize: "0.66cqw", color: p.ink, lineHeight: 1.2 }}>{r.code}</span>
            </div>

            <div className="flex shrink-0 justify-center" style={{ marginBottom: "-0.85cqw" }}>
              {renderSeal("sm")}
            </div>

            {resolvedSigners.map((signer, idx) => (
              <div key={`${signer.name}-${idx}`} className="min-w-0 flex-1 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- per-course signature */}
                <img src={signer.signatureUrl} alt="" className="mx-auto block object-contain" style={{ height: "4cqw", maxWidth: "15cqw", marginBottom: "-0.25cqw" }} />
                <div className="rounded-full" style={{ height: "0.14cqw", background: `linear-gradient(90deg, ${p.vibrant}, ${p.accent}, ${p.vibrant})`, marginBottom: "0.48cqw" }} />
                <p className="truncate font-semibold" style={{ fontSize: "1.22cqw", fontFamily: prompt, lineHeight: 1.22 }}>({signer.name})</p>
                <p className="line-clamp-2" style={{ fontSize: "0.96cqw", color: p.muted, lineHeight: 1.28, minHeight: "2.56em" }}>{signer.title || "ผู้ลงนาม"}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute" style={{ left: leftInset, right: "7.2cqw", bottom: "6.8cqw", height: "11.5cqw" }}>
            <div
              className="absolute bottom-0 left-0 flex items-end rounded-md shadow-xs"
              style={{ gap: "1.05cqw", padding: "0.52cqw 0.85cqw", background: "rgba(255,255,255,0.95)", border: `0.09cqw solid ${p.inner}38` }}
            >
              <span className="flex items-center justify-center rounded-sm bg-white" style={{ width: "7.7cqw", height: "7.7cqw", border: `0.1cqw solid ${p.accent}99`, padding: "0.26cqw" }}>
                <Image unoptimized src={qrSrc} alt="คิวอาร์โค้ดตรวจสอบวุฒิบัตร" width={384} height={384} style={{ width: "100%", height: "100%" }} />
              </span>
              <span style={{ fontSize: "1cqw", color: p.muted, lineHeight: 1.42 }}>
                <b className="block" style={{ color: p.title, fontFamily: prompt }}>{record ? "สแกนเพื่อตรวจสอบ · Verify" : "สแกนเพื่อเปิดหน้าตรวจสอบ"}</b>
                รหัสเอกสาร
                <span className="block font-mono" style={{ color: p.ink }}>{r.code}</span>
              </span>
            </div>

            <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: "-1.3cqw" }}>
              {renderSeal("lg")}
            </div>

            {signerCount === 1 ? (
              <div className="absolute bottom-0 right-0 text-center" style={{ width: "24cqw" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image */}
                <img src={resolvedSigners[0]!.signatureUrl} alt="" className="mx-auto block object-contain" style={{ height: "4.7cqw", maxWidth: "20cqw", marginBottom: "-0.3cqw" }} />
                <div className="rounded-full" style={{ height: "0.14cqw", background: `linear-gradient(90deg, ${p.vibrant}, ${p.accent}, ${p.vibrant})`, marginBottom: "0.62cqw" }} />
                <p className="font-semibold" style={{ fontSize: "1.54cqw", fontFamily: prompt }}>({resolvedSigners[0]!.name})</p>
                <p style={{ fontSize: "1.16cqw", color: p.muted }}>{resolvedSigners[0]!.title || "ผู้ลงนาม"}</p>
              </div>
            ) : (
              <div
                className="absolute bottom-0 right-0 rounded-md text-right shadow-xs"
                style={{ width: "24.5cqw", fontSize: "1.02cqw", lineHeight: 1.46, color: p.muted, padding: "0.52cqw 0.85cqw", background: "rgba(255,255,255,0.92)", border: `0.09cqw solid ${p.inner}30` }}
              >
                <b className="block" style={{ color: p.title, fontFamily: prompt }}>รับรองด้วยลายมือชื่อดิจิทัล</b>
                เอกสารฉบับนี้ออกผ่านระบบ {BRAND}
                <br />
                ลงนามอิเล็กทรอนิกส์ด้วย Ed25519
                <br />
                Verified Digital Credential
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
