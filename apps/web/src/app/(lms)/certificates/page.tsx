import { RefreshPendingPdf } from "@/components/certificate/PdfStatus";
import { CredentialWallet, type WalletCertificateItem } from "@/components/certificate/CredentialWallet";
import { ctx } from "@/server/context";
import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Award } from "lucide-react";
import { isDeveloperTestEmail } from "@upskill/core";
import { parseCourseSigners } from "@upskill/core/certificate-patterns";
import { Card, EmptyState, buttonClass } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DeveloperTestCertificateButton } from "@/components/certificate/DeveloperTestCertificateButton";
import { getCurrentUser } from "@/server/auth/session";
import { learnerOverview } from "@/server/courses/courses.service";
import { getCertificateDisplay } from "@/server/system-settings.service";

export const metadata: Metadata = { title: "วุฒิบัตรของฉัน" };

export default async function MyCertificatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <Suspense fallback={<LoadingSkeleton label="กำลังโหลดวุฒิบัตรของฉัน" />}>
      <CertificateList user={user} />
    </Suspense>
  );
}

async function CertificateList({ user }: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }) {
  const isDev = isDeveloperTestEmail(user.email);
  const [{ enrollments }, display, userProfile] = await Promise.all([
    learnerOverview(user.id),
    getCertificateDisplay(),
    ctx()
      .db.selectFrom("users")
      .select(["legal_name_locked_at", "legal_full_name_en"])
      .where("id", "=", user.id)
      .executeTakeFirst(),
  ]);

  const certEnrollments = enrollments.filter((e) => e.certificate_code);
  const claimable = enrollments.filter((e) => e.status === "completed" && e.credential_enabled && !e.certificate_code);

  const codes = certEnrollments.map((e) => e.certificate_code!).filter(Boolean);
  const snapshots = codes.length
    ? await ctx()
        .db.selectFrom("certificates as cert")
        .leftJoin("courses as c", "c.id", "cert.course_id")
        .select([
          "cert.certificate_code",
          "cert.document_type_snapshot",
          "cert.recipient_name_snapshot",
          "cert.course_title_snapshot",
          "cert.total_actual_study_sec",
          "cert.issued_at",
          "cert.expires_at",
          "cert.revoked_at",
          "cert.pdf_ready_at",
          "cert.pdf_failed_at",
          "cert.instructor_name_snapshot",
          "cert.signer_title_snapshot",
          "cert.signature_key_snapshot",
          "cert.signers_snapshot",
          "cert.template_snapshot",
          "c.slug",
          "c.credential_template_key",
          "c.credential_background_url",
        ])
        .where("cert.user_id", "=", user.id)
        .where("cert.certificate_code", "in", codes)
        .orderBy("cert.issued_at", "desc")
        .execute()
    : [];

  const walletItems: WalletCertificateItem[] = snapshots.map((s) => {
    const snapSigners = parseCourseSigners(s.signers_snapshot, {
      name: s.instructor_name_snapshot,
      title: s.signer_title_snapshot,
      signatureKey: s.signature_key_snapshot,
    })
      .filter((sg) => !!sg.signature_key && !!sg.name.trim())
      .map((sg) => ({
        name: sg.name,
        title: sg.title,
        signatureUrl: `/api/certificates/${encodeURIComponent(s.certificate_code)}/signature?slot=${encodeURIComponent(sg.id)}`,
      }));
    return {
      code: s.certificate_code,
      courseTitle: s.course_title_snapshot,
      slug: s.slug ?? "",
      documentType: s.document_type_snapshot,
      template: s.credential_template_key ?? s.template_snapshot ?? "royal",
      backgroundUrl: s.credential_background_url,
      recipientName: s.recipient_name_snapshot,
      recipientNameEn: userProfile?.legal_full_name_en ?? null,
      studySec: s.total_actual_study_sec,
      issuedAt: new Date(s.issued_at).toISOString(),
      expiresAt: s.expires_at ? new Date(s.expires_at).toISOString() : null,
      revokedAt: s.revoked_at ? new Date(s.revoked_at).toISOString() : null,
      pdfReady: Boolean(s.pdf_ready_at),
      pdfFailed: Boolean(s.pdf_failed_at),
      signerName: s.instructor_name_snapshot,
      signerTitle: s.signer_title_snapshot,
      signatureUrl: s.signature_key_snapshot ? `/api/certificates/${encodeURIComponent(s.certificate_code)}/signature` : null,
      signers: snapSigners,
    };
  });

  return (
    <>
      <RefreshPendingPdf pending={certEnrollments.some((c) => !c.revoked_at && !c.pdf_ready_at && !c.pdf_failed_at)} />
      <PageHeader
        title="วุฒิบัตรของฉัน"
        description="กระเป๋าวุฒิบัตรดิจิทัล 2 ภาษา ลงนามด้วย Ed25519 แสดง QR ให้สแกน ดาวน์โหลด PDF และแชร์เข้า LinkedIn ได้ทันที"
      />
      {isDev && certEnrollments.length === 0 && <DeveloperTestCertificateButton />}
      {claimable.length > 0 && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 border-success/30 bg-success/5 p-4">
          <Award className="h-5 w-5 text-success" />
          <p className="mr-auto text-sm">
            คุณเรียนจบ <span className="font-semibold">{claimable.length}</span> หลักสูตรที่พร้อมออกวุฒิบัตรแล้ว
          </p>
          {claimable.map((e) => (
            <Link key={e.slug} href={`/courses/${e.slug}/certificate`} className={buttonClass("default", "sm")}>
              {userProfile?.legal_name_locked_at ? "รับวุฒิบัตร" : "ยืนยันชื่อก่อนออกวุฒิบัตร"} · {e.title}
            </Link>
          ))}
        </Card>
      )}
      {walletItems.length === 0 ? (
        <EmptyState icon={<Award className="h-5 w-5" />} title="ยังไม่มีวุฒิบัตร" description="เรียนให้ครบและสอบผ่านเพื่อรับวุฒิบัตรใบแรกของคุณ" />
      ) : (
        <CredentialWallet items={walletItems} display={display} appOrigin={ctx().env.APP_ORIGIN} />
      )}
    </>
  );
}
