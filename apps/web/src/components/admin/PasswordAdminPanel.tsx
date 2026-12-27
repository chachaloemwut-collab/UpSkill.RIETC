"use client";

import { maskEmail } from "@/lib/mask-email";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AtSign, Check, Copy, KeyRound, Link2, LockOpen, Mail, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { Alert, Button, Dialog, Field, Input, useToast } from "@/components/ui";
import { useConfirm } from "@/components/common/ConfirmProvider";

type Result = { title: string; secret: string; lines: string[] } | null;

/** Same values as PROOF_METHODS in server/admin/password.service.ts (recorded in the audit log, never a photo) */
const PROOF_OPTIONS = [
  ["in_person_id_card", "พบตัวและดูบัตรประชาชนตัวจริง"],
  ["video_call_id_card", "วิดีโอคอลเห็นหน้าพร้อมบัตรประชาชน"],
  ["callback_profile_phone", "โทรกลับเบอร์ที่อยู่ในข้อมูลผู้เรียนของบัญชี"],
  ["callback_guardian_phone", "โทรกลับเบอร์ผู้ปกครองที่อยู่ในข้อมูลผู้เรียน"],
] as const;

function ProofSelect({ required }: { required: boolean }) {
  return (
    <Field label="ตรวจตัวตนเจ้าของบัญชีอย่างไร" hint="ติดต่อผ่านเบอร์ที่มีอยู่ในบัญชีหรือพบตัวเท่านั้น ห้ามใช้เบอร์ที่ผู้ขอเพิ่งให้มา และห้ามรับรูปบัตรทางแชท">
      <select name="proof" required={required} defaultValue="" className="block h-11 w-full rounded-md border bg-background px-3 text-sm">
        <option value="" disabled>เลือกวิธีตรวจตัวตน</option>
        {PROOF_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </Field>
  );
}

/**
 * Admin password tools for one member (see server/admin/password.service.ts):
 * email a reset link, hand over a single-use link, set a temporary password (must be changed at next login),
 * or clear the login throttle. The protected system owner never reaches this component.
 */
export function PasswordAdminPanel({ userId, email, emailVerified, mustChange }: { userId: string; email: string; emailVerified: boolean; mustChange: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [tempOpen, setTempOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [tempError, setTempError] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [copied, setCopied] = useState(false);
  const hasEmail = !email.endsWith(".invalid");

  async function call<T>(key: string, path: string, body: unknown = {}) {
    setBusy(key);
    const r = await api<T>(`/api/admin/users/${userId}/${path}`, { body });
    setBusy(null);
    if (!r.ok) toast({ title: "ทำรายการไม่สำเร็จ", description: r.message, variant: "destructive" });
    return r;
  }

  async function sendEmail(logout: boolean) {
    const msg = logout
      ? `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${maskEmail(email)} และออกจากระบบทุกอุปกรณ์ของผู้ใช้ทันที?`
      : `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${maskEmail(email)}? (ผู้ใช้ยังใช้งานต่อได้จนกว่าจะตั้งรหัสใหม่)`;
    if (!(await confirm({ title: msg, destructive: logout }))) return;
    const r = await call<{ sentTo: string }>(logout ? "email-logout" : "email", "reset-password", { logout });
    if (r.ok) {
      toast({ title: "บันทึกคำขอส่งอีเมลแล้ว", description: `ลิงก์ใช้ได้ 1 ชั่วโมง · ${r.data.sentTo}`, variant: "success" });
      router.refresh();
    }
  }

  async function createLink(proof?: string) {
    const r = await call<{ link: string; expiresAt: string }>("link", "reset-link", proof ? { proof } : {});
    if (r.ok) {
      setLinkOpen(false);
      setResult({
        title: "ลิงก์ตั้งรหัสผ่าน (ใช้ได้ครั้งเดียว)",
        secret: r.data.link,
        lines: [`ใช้ได้ถึง ${new Date(r.data.expiresAt).toLocaleString("th-TH")}`, "ส่งให้ผู้ใช้ทางช่องทางที่ยืนยันตัวตนแล้วเท่านั้น ใครมีลิงก์นี้ก็ตั้งรหัสผ่านของบัญชีนี้ได้"],
      });
      router.refresh();
    }
  }

  async function setTemporary(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setTempError(null);
    setBusy("temp");
    const proof = String(f.get("proof") ?? "");
    const r = await api<{ password: string; loginId: string }>(`/api/admin/users/${userId}/temporary-password`, {
      body: { password: String(f.get("password") ?? ""), ...(proof ? { proof } : {}) },
    });
    setBusy(null);
    if (!r.ok) return setTempError(r.message);
    setTempOpen(false);
    setResult({
      title: "รหัสผ่านชั่วคราว",
      secret: r.data.password,
      lines: [`ชื่อเข้าสู่ระบบ: ${r.data.loginId}`, "ผู้ใช้ต้องตั้งรหัสผ่านใหม่ของตนเองทันทีที่เข้าสู่ระบบด้วยรหัสนี้ รหัสนี้จะไม่แสดงอีก"],
    });
    router.refresh();
  }

  async function changeEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = String(f.get("email") ?? "").trim();
    setEmailError(null);
    if (!(await confirm({ title: `เปลี่ยนอีเมลของบัญชีเป็น ${next}?`, description: "ผู้ใช้จะถูกออกจากระบบทุกอุปกรณ์ ลิงก์เดิมทั้งหมดใช้ไม่ได้ ระบบส่งลิงก์ยืนยันอีเมลและตั้งรหัสผ่านไปที่อีเมลใหม่ และแจ้งไปที่อีเมลเดิม", destructive: true }))) return;
    setBusy("email-change");
    const r = await api<{ pending: boolean; sentTo: string; expiresAt: string }>(`/api/admin/users/${userId}/email`, { body: { email: next, proof: String(f.get("proof") ?? "") } });
    setBusy(null);
    if (!r.ok) return setEmailError(r.message);
    setEmailOpen(false);
    if (r.data.pending) toast({ title: "ส่งคำขอเปลี่ยนอีเมลแล้ว รอผู้ดูแลคนที่สองอนุมัติ", description: `อีเมลใหม่ ${r.data.sentTo} · ยังไม่เปลี่ยนบัญชีและยังไม่ส่งลิงก์จนกว่าจะอนุมัติ คำขอหมดอายุ ${new Date(r.data.expiresAt).toLocaleString("th-TH")}`, variant: "success" });
    else toast({ title: "เปลี่ยนอีเมลแล้ว", description: `ส่งลิงก์ไปที่ ${r.data.sentTo} ใช้ได้ถึง ${new Date(r.data.expiresAt).toLocaleString("th-TH")} แจ้งผู้ใช้ให้เปิดอีเมลใหม่`, variant: "success" });
    router.refresh();
  }

  async function unlock() {
    const r = await call("unlock", "unlock-login");
    if (r.ok) toast({ title: "ปลดล็อกการเข้าสู่ระบบแล้ว", description: "ผู้ใช้ลองเข้าสู่ระบบได้ทันที", variant: "success" });
  }

  async function copy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="grid gap-4">
      {mustChange && <Alert variant="warning" title="ผู้ใช้กำลังใช้รหัสผ่านชั่วคราว">จะต้องตั้งรหัสผ่านใหม่เมื่อเข้าสู่ระบบครั้งถัดไป</Alert>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Action icon={<Mail className="h-4 w-4" />} title="ส่งลิงก์ทางอีเมล" text="ผู้ใช้ตั้งรหัสเองผ่านลิงก์ในอีเมล (1 ชั่วโมง)" disabled={!hasEmail}>
          <Button size="sm" variant="outline" loading={busy === "email"} disabled={!hasEmail || !!busy} onClick={() => void sendEmail(false)}>ส่งลิงก์</Button>
          <Button size="sm" variant="outline" loading={busy === "email-logout"} disabled={!hasEmail || !!busy} onClick={() => void sendEmail(true)}>ส่งและออกจากระบบทุกอุปกรณ์</Button>
        </Action>
        <Action icon={<Link2 className="h-4 w-4" />} title="สร้างลิงก์ให้ส่งเอง" text="เมื่ออีเมลไปไม่ถึง: คัดลอกลิงก์ส่งทางช่องทางอื่น (24 ชั่วโมง ใช้ครั้งเดียว)">
          <Button size="sm" variant="outline" loading={busy === "link"} disabled={!!busy} onClick={() => (emailVerified ? void createLink() : setLinkOpen(true))}>สร้างลิงก์</Button>
        </Action>
        <Action icon={<KeyRound className="h-4 w-4" />} title="ตั้งรหัสผ่านชั่วคราว" text="แจ้งรหัสให้ผู้ใช้โดยตรง ผู้ใช้ต้องเปลี่ยนเป็นรหัสของตนเองเมื่อเข้าสู่ระบบ">
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { setTempError(null); setTempOpen(true); }}>ตั้งรหัสชั่วคราว</Button>
        </Action>
        <Action icon={<AtSign className="h-4 w-4" />} title="เปลี่ยนอีเมลให้" text="เมื่อผู้ใช้เข้าอีเมลเดิมไม่ได้แล้ว: ตรวจตัวตนก่อน แล้วระบบส่งลิงก์ยืนยันและตั้งรหัสผ่านไปที่อีเมลใหม่">
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { setEmailError(null); setEmailOpen(true); }}>เปลี่ยนอีเมล</Button>
        </Action>
        <Action icon={<LockOpen className="h-4 w-4" />} title="ปลดล็อกการเข้าสู่ระบบ" text="เมื่อผู้ใช้ลองรหัสผิดหลายครั้งจนถูกพักการเข้าสู่ระบบชั่วคราว">
          <Button size="sm" variant="outline" loading={busy === "unlock"} disabled={!!busy} onClick={() => void unlock()}>ปลดล็อก</Button>
        </Action>
      </div>

      <Dialog open={tempOpen} onOpenChange={setTempOpen} title="ตั้งรหัสผ่านชั่วคราว" description="ผู้ใช้จะถูกออกจากระบบทุกอุปกรณ์ และต้องตั้งรหัสผ่านใหม่ก่อนใช้งาน">
        <form onSubmit={setTemporary} className="grid gap-4">
          {tempError && <Alert variant="destructive" title={tempError} />}
          <Field label="รหัสผ่านชั่วคราว" hint="เว้นว่างเพื่อให้ระบบสุ่มรหัสที่อ่านออกเสียงง่าย (อย่างน้อย 12 ตัวอักษร)">
            <Input name="password" type="text" autoComplete="off" spellCheck={false} maxLength={256} className="font-mono" />
          </Field>
          {!emailVerified && <ProofSelect required />}
          {!emailVerified && <p className="text-sm text-muted-foreground">บัญชีนี้ยังไม่มีอีเมลที่ยืนยันแล้ว หลังตั้งรหัสใหม่ ผู้ใช้จะต้องผูกอีเมลก่อนใช้งาน</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setTempOpen(false)}>ยกเลิก</Button>
            <Button type="submit" loading={busy === "temp"}><RefreshCw className="h-4 w-4" /> ตั้งรหัสชั่วคราว</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen} title="สร้างลิงก์ให้ส่งเอง" description="บัญชีนี้ยังไม่มีอีเมลที่ยืนยันแล้ว กรุณาตรวจตัวตนเจ้าของบัญชีก่อนสร้างลิงก์">
        <form onSubmit={(e) => { e.preventDefault(); void createLink(String(new FormData(e.currentTarget).get("proof") ?? "")); }} className="grid gap-4">
          <ProofSelect required />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setLinkOpen(false)}>ยกเลิก</Button>
            <Button type="submit" loading={busy === "link"}><Link2 className="h-4 w-4" /> สร้างลิงก์</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={emailOpen} onOpenChange={setEmailOpen} title="เปลี่ยนอีเมลของบัญชี" description={`อีเมลปัจจุบัน ${maskEmail(email)} · ใช้เมื่อเจ้าของบัญชีเข้าอีเมลเดิมไม่ได้แล้วเท่านั้น`}>
        <form onSubmit={changeEmail} className="grid gap-4">
          {emailError && <Alert variant="destructive" title={emailError} />}
          <ProofSelect required />
          <Field label="อีเมลใหม่" hint="รับจากเจ้าของบัญชีโดยตรงระหว่างพบตัวหรือโทรกลับ ผู้ดูแลไม่ได้ยืนยันอีเมลแทน เจ้าของต้องกดลิงก์ในอีเมลใหม่เอง">
            <Input name="email" type="email" required maxLength={254} autoComplete="off" spellCheck={false} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEmailOpen(false)}>ยกเลิก</Button>
            <Button type="submit" loading={busy === "email-change"}><AtSign className="h-4 w-4" /> เปลี่ยนอีเมลและส่งลิงก์</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={!!result} onOpenChange={(v) => !v && setResult(null)} title={result?.title ?? ""}>
        {result && (
          <div className="grid gap-3">
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3">
              <code className="min-w-0 flex-1 break-all font-mono text-sm">{result.secret}</code>
              <Button size="sm" variant="outline" onClick={() => void copy()} aria-label="คัดลอก">
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            {result.lines.map((l) => <p key={l} className="text-sm text-muted-foreground">{l}</p>)}
            <Button className="justify-self-end" onClick={() => setResult(null)}>ปิด</Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function Action({ icon, title, text, disabled, children }: { icon: React.ReactNode; title: string; text: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid content-between gap-3 rounded-lg border p-4 ${disabled ? "opacity-60" : ""}`}>
      <div>
        <p className="flex items-center gap-2 text-sm font-medium">{icon} {title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
