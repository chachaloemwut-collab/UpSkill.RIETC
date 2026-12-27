"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { validateProfile, type ProfileErrors } from "@upskill/core/profile";
import { api } from "@/lib/api";
import { Alert, Button, useToast } from "@/components/ui";
import { PdpaNotice, ProfileFields, readProfile, type ProfileDefaults } from "./ProfileFields";

/** Create (first time, with PDPA consent) or update the member profile */
export function ProfileForm({ defaults, exists, namesLocked, googleSignup = false, returnTo }: { returnTo?: string | null; defaults: ProfileDefaults; exists: boolean; namesLocked: boolean; googleSignup?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [consentError, setConsentError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [needsRecovery, setNeedsRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const profile = readProfile(f);
    const errs = { ...validateProfile(profile).errors };
    // An existing profile keeps its stored national ID (the field is not shown); the server checks it again
    if (exists) delete errs.nationalId;
    const consent = f.get("pdpaConsent") === "on";
    setErrors(errs);
    setConsentError(exists || consent ? undefined : "ต้องยอมรับประกาศความเป็นส่วนตัวก่อนบันทึก");
    if (Object.keys(errs).length || (!exists && !consent)) {
      const form = e.currentTarget;
      setError("กรุณาตรวจสอบข้อมูลที่ไฮไลต์");
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]:not([type="hidden"]), input[name="pdpaConsent"]:not(:checked)')?.focus());
      return;
    }
    setNeedsRecovery(false);
    setBusy(true);
    setError(null);
    const r = await api(googleSignup ? "/api/auth/google/register" : "/api/user/profile", { method: googleSignup ? "POST" : "PUT", body: { ...profile, ...(exists ? {} : { pdpaConsent: consent }) } });
    setBusy(false);
    if (r.ok) {
      toast({ title: "บันทึกข้อมูลแล้ว", variant: "success" });
      router.push(returnTo ?? "/me");
      router.refresh();
    } else {
      setError(r.message);
      setNeedsRecovery(r.code === "NATIONAL_ID_IN_USE");
    }
  }
  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-4" noValidate>
      {error && <Alert variant="destructive" title={error} />}
      {needsRecovery && (
        <nav aria-label="กู้คืนบัญชีเดิม" className="grid gap-2">
          <Link href="/forgot-password" className="inline-flex min-h-11 items-center underline">ตั้งรหัสผ่านใหม่ทางอีเมลเดิม</Link>
          <Link href="/recovery" className="inline-flex min-h-11 items-center underline">เข้าอีเมลเดิมไม่ได้ ติดต่อเจ้าหน้าที่เพื่อกู้บัญชี</Link>
        </nav>
      )}
      <ProfileFields defaults={defaults} errors={errors} namesLocked={namesLocked} />
      {!exists && <PdpaNotice error={consentError} />}
      <div><Button type="submit" loadingState="saving" loading={busy}><Save className="h-4 w-4" /> {googleSignup ? "ยืนยันการสมัครสมาชิก" : "บันทึกข้อมูล"}</Button></div>
    </form>
  );
}
