import { z } from "zod";
import { RATE_LIMITS } from "@upskill/infra/rate-limit";
import { route } from "@/server/http";
import { changeEmailBinding, resendEmailBinding, verifyEmailBinding } from "@/server/auth/email-binding.service";

const Token = z.string().min(40).max(64);
const Body = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("resend"), token: Token }),
  z.strictObject({ action: z.literal("change"), token: Token, email: z.string().min(3).max(254) }),
  z.strictObject({ action: z.literal("verify"), token: Token, code: z.string().min(6).max(12) }),
]);

// The binding token proves the password was correct; per-account limits live in the service (keyed on the user)
export const POST = route<typeof Body>(
  { auth: "none", body: Body, rateLimit: ({ ip }) => [[RATE_LIMITS.loginPerIp, ip]] },
  async ({ body, ip, userAgent }) => {
    const meta = { ip, userAgent };
    if (body.action === "resend") return { ok: true, ...(await resendEmailBinding(body.token)) };
    if (body.action === "change") return { ok: true, ...(await changeEmailBinding(body.token, body.email, meta)) };
    return { ok: true, ...(await verifyEmailBinding(body.token, body.code, meta)) };
  },
);
