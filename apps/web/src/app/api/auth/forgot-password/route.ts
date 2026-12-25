import { requireOutboundEmail } from "@/server/admin/email-settings.service";
import { z } from "zod";
import { RATE_LIMITS } from "@upskill/infra/rate-limit";
import { route } from "@/server/http";
import { LoginIdentifier } from "@/server/auth/login-identifier";
import { emailKey, nationalIdKey } from "@/server/rate-keys";
import { forgotPassword } from "@/server/auth/auth.service";

// "email" keeps its name for old clients; it may also be a username (same rule as the login form).
// national_id (optional): find the account by national ID; the link still goes only to the registered email.
const Body = z.strictObject({ email: LoginIdentifier, national_id: z.string().min(13).max(20).optional() });

// Per-account limit prevents mail-bombing a victim's inbox; it applies to unknown emails too (no enumeration).
// Per-national-ID limit stops one ID from being tried with many addresses.
export const POST = route<typeof Body>(
  {
    auth: "none",
    body: Body,
    rateLimit: ({ ip, body }) => [
      [RATE_LIMITS.loginPerIp, ip],
      [RATE_LIMITS.forgotPasswordPerAccount, emailKey(body.email)],
      ...(body.national_id ? [[RATE_LIMITS.forgotPasswordPerNationalId, nationalIdKey(body.national_id)] as [typeof RATE_LIMITS.forgotPasswordPerNationalId, string]] : []),
    ],
  },
  async ({ body }) => {
    await requireOutboundEmail();
    await forgotPassword(body.email, body.national_id);
    return { ok: true, message: "หากข้อมูลตรงกับบัญชี ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลของบัญชี (ลิงก์ใช้ได้ 1 ชั่วโมง) หากไม่ได้รับภายใน 10 นาที ให้ดูในโฟลเดอร์จดหมายขยะ หรือแจ้งงานทะเบียนที่หน้ากู้บัญชี" };
  },
);
