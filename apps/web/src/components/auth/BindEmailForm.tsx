"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Alert, Button, Field, Input, buttonClass } from "@/components/ui";
import { EmailUnavailableNotice } from "./EmailUnavailableNotice";

/**
 * Shown after a correct password when the account has no verified email (see server/auth/email-binding.service.ts).
 * The user can resend to the current address, switch to another address, and type the 6-digit code to continue.
 */
export function BindEmailForm({ token, email, canResend, pending }: { token: string; email: string; canResend: boolean; pending: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(pending);
  const [changing, setChanging] = useState(!canResend);
  const [emailDown, setEmailDown] = useState(false);

  async function call<T>(key: string, body: Record<string, string>) {
    setBusy(key);
    setError(null);
    const r = await api<T>("/api/auth/bind-email", { body: { token, ...body } });
    setBusy(null);
    if (!r.ok) {
      if (r.code === "INVALID_OR_EXPIRED_TOKEN") setExpired(true);
      if (r.code === "EMAIL_UNAVAILABLE") setEmailDown(true);
      else setError(r.message);
    }
    return r;
  }

  async function resend() {
    const r = await call<{ sentTo: string }>("resend", { action: "resend" });
    if (r.ok) setSentTo(r.data.sentTo);
  }

  async function change(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = await call<{ sentTo: string }>("change", { action: "change", email: String(new FormData(e.currentTarget).get("email") ?? "") });
    if (r.ok) { setSentTo(r.data.sentTo); setChanging(false); }
  }

  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = await call<{ redirectTo: string }>("verify", { action: "verify", code: String(new FormData(e.currentTarget).get("code") ?? "") });
    if (r.ok) {
      router.replace(r.data.redirectTo.startsWith("/") ? r.data.redirectTo : "/");
      router.refresh();
    }
  }

  if (expired)
    return (
      <div className="grid gap-4">
        <Alert variant="warning" title="หน้านี้หมดเวลาแล้ว">เข้าสู่ระบบอีกครั้งเพื่อผูกอีเมลต่อ</Alert>
        <Link href="/login" className={buttonClass("default", "lg", "w-full")}>กลับไปหน้าเข้าสู่ระบบ</Link>
      </div>
    );

  return (
    <div className="grid gap-6">
      {error && <Alert variant="destructive" title={error} />}
      {emailDown && <EmailUnavailableNotice purpose="code" />}
      <section className="grid gap-3 rounded-lg border p-4">
        <p className="text-sm">
          อีเมลของบัญชีตอนนี้คือ <span className="font-medium">{email}</span>
          {canResend ? " และยังไม่ได้ยืนยัน" : " ซึ่งใช้ยืนยันไม่ได้แล้ว กรุณาใช้อีเมลอื่นที่คุณเปิดได้"}
        </p>
        {sentTo && <Alert variant="success" title={`ส่งรหัส 6 หลักไปที่ ${sentTo} แล้ว`}>เปิดอีเมล “รหัสยืนยันอีเมล” แล้วกรอกรหัสด้านล่างภายใน 15 นาที ถ้าไม่พบให้ดูในโฟลเดอร์จดหมายขยะ</Alert>}
        <div className="flex flex-wrap gap-2">
          {canResend && (
            <Button variant="outline" loading={busy === "resend"} disabled={!!busy} onClick={() => void resend()}>
              <MailCheck className="h-4 w-4" /> ส่งรหัสไปที่ {email}
            </Button>
          )}
          {!changing && <Button variant="ghost" disabled={!!busy} onClick={() => setChanging(true)}>ใช้อีเมลอื่น</Button>}
        </div>
      </section>

      {changing && (
        <form onSubmit={change} className="grid gap-3 rounded-lg border p-4">
          <Field label="อีเมลที่คุณเปิดได้" hint="ระบบจะส่งรหัสไปที่อีเมลนี้ เมื่อยืนยันแล้วจะใช้เป็นอีเมลหลักของบัญชี">
            <Input name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} className="h-11" />
          </Field>
          <Button type="submit" loading={busy === "change"} disabled={!!busy && busy !== "change"}>ส่งรหัสไปที่อีเมลนี้</Button>
        </form>
      )}

      <form onSubmit={verify} className="grid gap-3">
        <Field label="รหัส 6 หลักจากอีเมล" hint="หรือกดลิงก์ในอีเมลแล้วเข้าสู่ระบบอีกครั้ง">
          <Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required maxLength={7} className="h-11 text-center font-mono text-lg tracking-widest" />
        </Field>
        <Button type="submit" size="lg" loading={busy === "verify"} disabled={!!busy && busy !== "verify"} className="w-full">ยืนยันและเข้าใช้งาน</Button>
      </form>

      <p className="text-sm text-muted-foreground">
        เข้าอีเมลใดไม่ได้เลย? ติดต่องานทะเบียนหรือ <Link href="/recovery" className="underline">แจ้งเรื่องกู้บัญชี</Link> เจ้าหน้าที่จะติดต่อกลับทางเบอร์ที่ให้ไว้ในบัญชี แล้วเปลี่ยนอีเมลให้หลังตรวจตัวตน
      </p>
    </div>
  );
}
