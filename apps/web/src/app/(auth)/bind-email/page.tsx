import type { Metadata } from "next";
import Link from "next/link";
import { Alert, buttonClass } from "@/components/ui";
import { AuthHeading } from "@/components/auth/AuthForms";
import { BindEmailForm } from "@/components/auth/BindEmailForm";
import { inspectEmailBinding } from "@/server/auth/email-binding.service";

// The token is in the URL: never send it to other sites via Referer
export const metadata: Metadata = { title: "ผูกอีเมลก่อนใช้งาน", referrer: "strict-origin", robots: { index: false } };

export default async function BindEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const info = token && /^[A-Za-z0-9_-]{40,64}$/.test(token) ? await inspectEmailBinding(token) : { valid: false as const };
  return (
    <>
      <AuthHeading title="ผูกอีเมลก่อนใช้งาน" description="บัญชีต้องมีอีเมลที่คุณยืนยันเอง เพื่อใช้กู้บัญชีและรับข่าวการอบรม" />
      {info.valid && token ? (
        <BindEmailForm token={token} email={info.email} canResend={info.canResend} pending={info.pending} />
      ) : (
        <div className="grid gap-4">
          <Alert variant="warning" title="หน้านี้หมดเวลาแล้ว">เข้าสู่ระบบอีกครั้งเพื่อผูกอีเมลต่อ หน้านี้ใช้ได้ 30 นาทีหลังเข้าสู่ระบบ</Alert>
          <Link href="/login" className={buttonClass("default", "lg", "w-full")}>กลับไปหน้าเข้าสู่ระบบ</Link>
        </div>
      )}
    </>
  );
}
