import { learnerReturn } from "@/lib/learner-return";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthHeading, RegisterForm } from "@/components/auth/AuthForms";
import { isGoogleEnabled } from "@/server/auth/google";
import { getCurrentUser } from "@/server/auth/session";
import { emailSignupAvailable } from "@/server/admin/email-settings.service";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const returnTo = learnerReturn((await searchParams).next);
  const current = await getCurrentUser();
  if (current) redirect(current.isSystemOwner ? "/admin" : returnTo ?? "/");
  return (
    <>
      <AuthHeading title="สร้างบัญชีใหม่" description="สมัครสมาชิกเพื่อเข้าถึงหลักสูตรและติดตามผลการเรียน" />
      <RegisterForm returnTo={returnTo} googleEnabled={await isGoogleEnabled()} emailSignupAvailable={await emailSignupAvailable()} />
    </>
  );
}
