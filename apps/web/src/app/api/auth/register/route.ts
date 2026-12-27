import { z } from "zod";
import { RATE_LIMITS } from "@upskill/infra/rate-limit";
import { route } from "@/server/http";
import { register } from "@/server/auth/auth.service";
import { ProfileBody } from "@/server/auth/profile.service";
import { requireEmailSignup } from "@/server/admin/email-settings.service";

const Body = z.strictObject({
  next: z.string().max(300).optional(),
  email: z.email().max(254),
  password: z.string().min(1).max(256),
  profile: ProfileBody,
  // The member read the privacy notice (PDPA) shown on the sign-up page and agrees to it
  pdpaConsent: z.boolean(),
});

export const POST = route<typeof Body>(
  { auth: "none", body: Body, rateLimit: ({ ip }) => [[RATE_LIMITS.registerPerIp, ip]] },
  async ({ body, ip, userAgent }) => {
    // AU14: refused for everyone alike (before any lookup), so it reveals nothing about existing accounts
    await requireEmailSignup();
    await register(body, { ip, userAgent });
    // Same response whether or not the email already exists (anti-enumeration)
    return { ok: true, message: "หากอีเมลนี้ยังไม่ได้ยืนยัน ระบบจะส่งลิงก์ยืนยันไปยังอีเมลที่กรอก" };
  },
);
