"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, CheckCircle2, Clock, ExternalLink, Maximize2, QrCode, Search, ShieldCheck, Share2 } from "lucide-react";
import {
  DEFAULT_ISSUER_TH,
  formalEnglishDate,
  formalThaiDate,
  type CertificateDisplay,
  type CertificateSignerView,
} from "@upskill/core/certificate-patterns";
import { formatStudyDurationTh } from "@upskill/core/study-hours";
import { CopyButton, DownloadButton } from "@/components/buttons";
import { DownloadCertificateButton } from "@/components/course/CertificatePanel";
import { CertificatePreview } from "@/components/certificate/CertificatePreview";
import { PdfStatus } from "@/components/certificate/PdfStatus";
import { OriginSheet } from "@/components/overlays";
import { StatPill } from "@/components/widgets";
import { Badge, Card, Dialog, Input, buttonClass } from "@/components/ui";
import { motionToast } from "@/components/notify";
import { cn } from "@/lib/utils";

export interface WalletCertificateItem {
  code: string;
  courseTitle: string;
  slug: string;
  documentType: string;
  template: string;
  backgroundUrl?: string | null;
  recipientName: string;
  recipientNameEn?: string | null;
  studySec: number;
  issuedAt: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  pdfReady?: boolean;
  pdfFailed?: boolean;
  signerName?: string | null;
  signerTitle?: string | null;
  signatureUrl?: string | null;
  signers?: CertificateSignerView[];
  approvedAchievement?: string | null;
}

export interface CredentialWalletProps {
  items: WalletCertificateItem[];
  display?: CertificateDisplay;
  appOrigin?: string;
  /** Local preview mode simulates PDF download fill instead of hitting the backend download API. */
  previewMode?: boolean;
  /** Optional mobile container simulation width for showcase testing. */
  compactGrid?: boolean;
  className?: string;
}

function buildLinkedInCertUrl(item: WalletCertificateItem, verifyUrl: string, issuerName: string): string {
  const issued = new Date(item.issuedAt);
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: item.courseTitle,
    organizationName: issuerName,
    issueYear: String(issued.getFullYear()),
    issueMonth: String(issued.getMonth() + 1),
    certUrl: verifyUrl,
    certId: item.code,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

/**
 * Modern Learner Digital Credential Wallet:
 * Mobile-first elevated A4 certificate cards, fullscreen zoom preview, swipeable QR OriginSheet,
 * 1-tap verification link copy, LinkedIn certification share, and animated PDF download.
 */
export function CredentialWallet({
  items,
  display,
  appOrigin = "https://upskillreskill.rietc.ac.th",
  previewMode = false,
  compactGrid = false,
  className,
}: CredentialWalletProps) {
  const [filter, setFilter] = React.useState<"all" | "active" | "revoked">("all");
  const [query, setQuery] = React.useState("");
  const [qrItem, setQrItem] = React.useState<WalletCertificateItem | null>(null);
  const [zoomItem, setZoomItem] = React.useState<WalletCertificateItem | null>(null);

  const issuerName = display?.issuer_name?.trim() || DEFAULT_ISSUER_TH;
  const activeItems = items.filter((i) => !i.revokedAt && i.documentType !== "development_test");
  const totalStudyHours = Math.round(activeItems.reduce((sum, i) => sum + i.studySec, 0) / 3600);

  const filtered = items.filter((item) => {
    if (filter === "active" && item.revokedAt) return false;
    if (filter === "revoked" && !item.revokedAt) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return item.courseTitle.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
    }
    return true;
  });

  const verifyUrlFor = (code: string) => `${appOrigin.replace(/\/$/, "")}/verify/${encodeURIComponent(code)}`;

  return (
    <div className={cn("grid gap-6", className)}>
      {/* Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-gradient-to-br from-primary/6 via-card to-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <StatPill label="วุฒิบัตรที่ใช้งานได้" value={activeItems.length} />
          <StatPill label="ชั่วโมงอบรมรับรอง" value={totalStudyHours} format={(n) => `${n.toLocaleString("th-TH")} ชม.`} />
        </div>
        <div className="flex items-center gap-2 rounded-full border bg-background/90 px-3.5 py-2 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-[hsl(var(--success))]" aria-hidden />
          <span>ลงนามดิจิทัล Ed25519 · ตรวจสอบสาธารณะได้ตลอด 24 ชม.</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      {items.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-full border bg-muted/50 p-1" role="group" aria-label="กรองสถานะวุฒิบัตร">
            {(
              [
                ["all", `ทั้งหมด (${items.length})`],
                ["active", `ใช้งานได้ (${items.filter((i) => !i.revokedAt).length})`],
                ...(items.some((i) => i.revokedAt) ? ([["revoked", `เพิกถอน (${items.filter((i) => i.revokedAt).length})`]] as const) : []),
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={cn(
                  "min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors",
                  filter === key ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {items.length >= 3 && (
            <div className="relative min-w-52 flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อหลักสูตรหรือรหัส…"
                aria-label="ค้นหาวุฒิบัตร"
                className="pl-9"
              />
            </div>
          )}
        </div>
      )}

      {/* Credential Wallet Cards */}
      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">ไม่พบวุฒิบัตรตามเงื่อนไขที่เลือก</Card>
      ) : (
        <div className={cn("grid gap-5", compactGrid ? "grid-cols-1" : "md:grid-cols-2")}>
          {filtered.map((item, idx) => {
            const isTest = item.documentType === "development_test";
            const isRevoked = Boolean(item.revokedAt);
            const issuedDate = new Date(item.issuedAt);
            const verifyUrl = verifyUrlFor(item.code);
            const studyText = formatStudyDurationTh(item.studySec);

            return (
              <Card
                key={item.code}
                className="group flex animate-slide-up flex-col overflow-hidden border-border/85 shadow-sm transition-all hover:shadow-md [animation-fill-mode:both]"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                {/* Miniature Live A4 Artwork Stage */}
                <div className="relative border-b bg-gradient-to-br from-muted/70 via-muted/40 to-primary/5 p-3.5 sm:p-4">
                  <button
                    type="button"
                    onClick={() => setZoomItem(item)}
                    className="relative block w-full rounded-lg text-left transition-transform duration-300 group-hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={`ขยายดูวุฒิบัตร ${item.courseTitle}`}
                  >
                    <CertificatePreview
                      template={item.template}
                      backgroundUrl={item.backgroundUrl}
                      documentType={item.documentType}
                      approvedAchievement={item.approvedAchievement}
                      courseTitle={item.courseTitle}
                      signerName={item.signerName}
                      signerTitle={item.signerTitle}
                      signatureUrl={item.signatureUrl}
                      signers={item.signers}
                      display={display}
                      record={{
                        recipientName: item.recipientName,
                        recipientNameEn: item.recipientNameEn,
                        studyText,
                        issuedAt: issuedDate,
                        expiresAt: item.expiresAt ?? null,
                        code: item.code,
                      }}
                    />
                    <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white opacity-90 backdrop-blur sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" aria-hidden /> ขยายดู
                    </span>
                  </button>
                </div>

                {/* Metadata & Mobile-First Action Bar */}
                <div className="flex flex-1 flex-col gap-3.5 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-base font-semibold leading-snug">{item.courseTitle}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>ออกเมื่อ {formalThaiDate(issuedDate)}</span>
                        <span>·</span>
                        <span>{formalEnglishDate(issuedDate)}</span>
                      </p>
                    </div>
                    {isRevoked ? (
                      <Badge variant="destructive" className="shrink-0">ถูกเพิกถอน</Badge>
                    ) : isTest ? (
                      <Badge variant="warning" className="shrink-0">TEST / DEV</Badge>
                    ) : (
                      <Badge variant="success" className="shrink-0 gap-1">
                        <CheckCircle2 className="h-3 w-3" aria-hidden /> ใช้งานได้
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/35 px-3 py-2 text-xs">
                    <span className="font-mono font-medium tracking-wide text-foreground">{item.code}</span>
                    {!isTest && (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" aria-hidden /> {studyText}
                      </span>
                    )}
                  </div>

                  {!previewMode && !isRevoked && <PdfStatus ready={Boolean(item.pdfReady)} failed={Boolean(item.pdfFailed)} />}

                  {/* Primary & Sharing Actions (>= 44px touch friendly) */}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    {!isRevoked &&
                      (previewMode ? (
                        <DownloadButton
                          size="sm"
                          doneLabel="ดาวน์โหลดแล้ว"
                          onDownload={async (report) => {
                            for (let p = 0.2; p <= 1; p += 0.2) {
                              report(p);
                              await new Promise((r) => setTimeout(r, 120));
                            }
                            motionToast({ title: `ดาวน์โหลด ${item.code}.pdf เรียบร้อย (ตัวอย่าง)`, tone: "success" });
                          }}
                        >
                          ดาวน์โหลด PDF
                        </DownloadButton>
                      ) : (
                        <DownloadCertificateButton code={item.code} size="sm" />
                      ))}

                    <button
                      type="button"
                      onClick={() => setQrItem(item)}
                      className={buttonClass("outline", "sm", "min-h-10 gap-1.5")}
                    >
                      <QrCode className="h-3.5 w-3.5" aria-hidden /> QR แสดงให้สแกน
                    </button>

                    <CopyButton text={verifyUrl} size="sm" variant="outline">
                      คัดลอกลิงก์
                    </CopyButton>

                    {!isRevoked && !isTest && (
                      <a
                        href={buildLinkedInCertUrl(item, verifyUrl, issuerName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass("outline", "sm", "min-h-10 gap-1.5")}
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden /> เพิ่มเข้า LinkedIn
                      </a>
                    )}

                    {!previewMode && (
                      <Link prefetch={false} href={`/documents/certificates/${item.code}`} className={buttonClass("ghost", "sm", "min-h-10 gap-1")}>
                        <Award className="h-3.5 w-3.5" aria-hidden /> หน้าเต็ม
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Swipeable Mobile-Friendly QR Verification OriginSheet */}
      <OriginSheet
        open={Boolean(qrItem)}
        onOpenChange={(open) => !open && setQrItem(null)}
        title="แสดง QR เพื่อตรวจสอบวุฒิบัตร"
        description={qrItem ? qrItem.courseTitle : undefined}
      >
        {qrItem && (
          <div className="grid justify-items-center gap-4 py-2 text-center">
            <div className="rounded-2xl border-2 border-primary/20 bg-white p-4 shadow-xs">
              <Image
                unoptimized
                src={`/api/public/verification-qr/${encodeURIComponent(/^CERT-\d{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/.test(qrItem.code) ? qrItem.code : "sample")}`}
                alt={`QR Code สำหรับตรวจสอบวุฒิบัตร ${qrItem.code}`}
                width={220}
                height={220}
                className="h-52 w-52"
              />
            </div>
            <div className="grid gap-1">
              <p className="text-xs text-muted-foreground">รหัสเอกสาร (Credential Code)</p>
              <p className="font-mono text-base font-bold tracking-wider">{qrItem.code}</p>
              <p className="text-xs text-muted-foreground">{qrItem.recipientName}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <CopyButton text={qrItem.code} size="sm" variant="outline">
                คัดลอกรหัส
              </CopyButton>
              <CopyButton text={verifyUrlFor(qrItem.code)} size="sm" variant="default">
                คัดลอกลิงก์ตรวจสอบ
              </CopyButton>
              <Link href={`/verify/${qrItem.code}`} className={buttonClass("outline", "sm", "gap-1.5")}>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden /> เปิดหน้าตรวจสอบ
              </Link>
            </div>
          </div>
        )}
      </OriginSheet>

      {/* Fullscreen A4 Zoom Modal */}
      <Dialog
        open={Boolean(zoomItem)}
        onOpenChange={(open) => !open && setZoomItem(null)}
        title={zoomItem ? `วุฒิบัตร: ${zoomItem.courseTitle}` : "ตัวอย่างวุฒิบัตร"}
        description={zoomItem ? `รหัสเอกสาร ${zoomItem.code}` : undefined}
        className="max-w-5xl"
      >
        {zoomItem && (
          <div className="grid gap-4">
            <CertificatePreview
              template={zoomItem.template}
              backgroundUrl={zoomItem.backgroundUrl}
              documentType={zoomItem.documentType}
              approvedAchievement={zoomItem.approvedAchievement}
              courseTitle={zoomItem.courseTitle}
              signerName={zoomItem.signerName}
              signerTitle={zoomItem.signerTitle}
              signatureUrl={zoomItem.signatureUrl}
              signers={zoomItem.signers}
              display={display}
              record={{
                recipientName: zoomItem.recipientName,
                recipientNameEn: zoomItem.recipientNameEn,
                studyText: formatStudyDurationTh(zoomItem.studySec),
                issuedAt: zoomItem.issuedAt,
                expiresAt: zoomItem.expiresAt ?? null,
                code: zoomItem.code,
              }}
            />
            <div className="flex flex-wrap justify-end gap-2">
              <CopyButton text={verifyUrlFor(zoomItem.code)} size="sm" variant="outline">
                คัดลอกลิงก์ตรวจสอบ
              </CopyButton>
              {!previewMode && (
                <Link href={`/verify/${zoomItem.code}`} className={buttonClass("outline", "sm", "gap-1.5")}>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden /> เปิดหน้าตรวจสอบ
                </Link>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
