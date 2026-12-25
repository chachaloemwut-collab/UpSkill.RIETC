/**
 * Email binding: every account must have an email that its owner verified before the account can be used.
 *
 * Login with the correct password but no verified email does not fail any more (that left people stuck between
 * "verify your email" and "the email never arrived"). It issues a 30-minute binding token instead and sends the
 * user to /bind-email, where they can resend the verification, replace a mistyped or unreachable address, or
 * type the 6-digit code from the email. Only a verified code opens a session. The token never resets a password.
 *
 * Opt-in: only EMAIL_BINDING_REQUIRED=on turns the requirement on. Unset or any other value keeps the previous
 * rule, so a deploy never forces binding before the legacy-account report, fixes and a mail test are done.
 */
import "server-only";
import { z } from "zod";
import { generateToken, hashToken } from "@upskill/core";
import { hitRateLimit, RATE_LIMITS } from "@upskill/infra/rate-limit";
import type { Database, Tx } from "@upskill/db";
import { maskEmail } from "@/lib/mask-email";
import { ctx } from "../context";
import { HttpError } from "../http";
import { audit } from "../audit";
import { requireOutboundEmail } from "../admin/email-settings.service";
import { emailKey } from "../rate-keys";
import { createSession } from "./session";
import { VERIFY_CODE_MAX_ATTEMPTS, addVerificationEmail, completeEmailVerification, verificationCodeHash } from "./auth.service";

export const EMAIL_BINDING_TTL_MS = 30 * 60_000;

type Meta = { ip: string; userAgent: string };

export function emailBindingRequired(): boolean {
  return process.env.EMAIL_BINDING_REQUIRED === "on";
}

/** True when this account may not get a session until an email is bound. */
export function needsEmailBinding(u: { is_system_owner: boolean; email_verified_at: Date | null }): boolean {
  return emailBindingRequired() && !u.is_system_owner && !u.email_verified_at;
}

/** Where login should send an account without a verified email, or null when no binding is needed. */
export async function emailBindingRedirect(userId: string, meta: Meta): Promise<string | null> {
  const { db } = ctx();
  const u = await db.selectFrom("users").select(["is_system_owner", "email_verified_at"]).where("id", "=", userId).executeTakeFirst();
  if (!u || !needsEmailBinding(u)) return null;
  const token = generateToken();
  await db
    .insertInto("email_binding_tokens")
    .values({ user_id: userId, token_hash: hashToken(token), expires_at: new Date(Date.now() + EMAIL_BINDING_TTL_MS) })
    .execute();
  await audit(db, { action: "auth.email_binding_required", userId, ip: meta.ip, userAgent: meta.userAgent });
  return `/bind-email?token=${token}`;
}

type Binding = {
  id: string;
  user_id: string;
  email: string;
  email_verified_at: Date | null;
  registrar_recovered_at: Date | null;
  created_at: Date;
  legal_full_name_th: string | null;
};

async function loadBinding(db: Database | Tx, token: string): Promise<Binding> {
  const row = await db
    .selectFrom("email_binding_tokens as b")
    .innerJoin("users as u", "u.id", "b.user_id")
    .select(["b.id", "b.user_id", "u.email", "u.email_verified_at", "u.registrar_recovered_at", "u.created_at", "u.legal_full_name_th"])
    .where("b.token_hash", "=", hashToken(token))
    .where("b.used_at", "is", null)
    .where("b.expires_at", ">", new Date())
    .where("u.status", "=", "active")
    .where("u.deleted_at", "is", null)
    .where("u.is_system_owner", "=", false)
    .executeTakeFirst();
  if (!row) throw new HttpError(400, "INVALID_OR_EXPIRED_TOKEN");
  return row;
}

/** The current address can receive a verification only if it is real and not retired by a registrar recovery. */
const deliverable = (b: Pick<Binding, "email" | "registrar_recovered_at" | "email_verified_at">) =>
  !b.email.endsWith(".invalid") && !(b.registrar_recovered_at && !b.email_verified_at);

async function limit(userId: string) {
  const r = await hitRateLimit(ctx().redis, RATE_LIMITS.emailBindingPerAccount, emailKey("bind:" + userId));
  if (!r.allowed) throw new HttpError(429, "RATE_LIMITED", undefined, { "Retry-After": String(r.retryAfterSec) });
}

/** Read-only check for the page: is the link still valid, and where would a resend go. */
export async function inspectEmailBinding(token: string): Promise<{ valid: false } | { valid: true; email: string; canResend: boolean; pending: string | null }> {
  try {
    const b = await loadBinding(ctx().db, token);
    const pending = await ctx().db
      .selectFrom("user_emails")
      .select("email")
      .where("user_id", "=", b.user_id)
      .where("is_primary", "=", false)
      .where("verified_at", "is", null)
      .orderBy("created_at", "desc")
      .executeTakeFirst();
    return { valid: true, email: maskEmail(b.email), canResend: deliverable(b), pending: pending ? maskEmail(pending.email) : null };
  } catch (err) {
    if (err instanceof HttpError) return { valid: false };
    throw err;
  }
}

/** Send a new link and code to the current address. */
export async function resendEmailBinding(token: string): Promise<{ sentTo: string }> {
  await requireOutboundEmail();
  const { db } = ctx();
  const b = await loadBinding(db, token);
  await limit(b.user_id);
  if (!deliverable(b)) throw new HttpError(409, "EMAIL_REPLACEMENT_REQUIRED");
  await db.transaction().execute((trx) => addVerificationEmail(trx, b.user_id, b.email));
  return { sentTo: maskEmail(b.email) };
}

const Email = z.email().max(254);

/**
 * Use another address: it is added as an unverified secondary address and gets the link and code. Once verified
 * it becomes the primary address (see promoteIfPrimaryUnverified) and the unverified old one is removed.
 */
export async function changeEmailBinding(token: string, emailRaw: string, meta: Meta): Promise<{ sentTo: string }> {
  await requireOutboundEmail();
  const email = emailRaw.trim().toLowerCase();
  if (!Email.safeParse(email).success || email.endsWith(".invalid")) throw new HttpError(400, "INVALID_EMAIL");
  const { db } = ctx();
  const b = await loadBinding(db, token);
  await limit(b.user_id);
  if (email === b.email.toLowerCase()) {
    if (!deliverable(b)) throw new HttpError(409, "EMAIL_REPLACEMENT_REQUIRED");
    await db.transaction().execute((trx) => addVerificationEmail(trx, b.user_id, b.email));
    return { sentTo: maskEmail(b.email) };
  }
  await db.transaction().execute(async (trx) => {
    const takenByUser = await trx.selectFrom("users").select("id").where("email", "=", email).where("id", "!=", b.user_id).executeTakeFirst();
    const existing = await trx.selectFrom("user_emails").select(["id", "user_id"]).where("email", "=", email).executeTakeFirst();
    if (takenByUser || (existing && existing.user_id !== b.user_id)) throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "อีเมลนี้ถูกใช้งานในระบบแล้ว");
    // Only one pending replacement at a time: earlier unverified secondaries of this account are dropped
    await trx.deleteFrom("user_emails").where("user_id", "=", b.user_id).where("is_primary", "=", false).where("verified_at", "is", null).where("email", "!=", email).execute();
    if (!existing) await trx.insertInto("user_emails").values({ user_id: b.user_id, email, is_primary: false, verified_at: null }).execute();
    await addVerificationEmail(trx, b.user_id, email);
  });
  await audit(db, { action: "user.email_added", userId: b.user_id, entityType: "user", entityId: b.user_id, ip: meta.ip, userAgent: meta.userAgent, details: { email: maskEmail(email), via: "email_binding" } });
  return { sentTo: maskEmail(email) };
}

const Code = z.string().regex(/^\d{6}$/);

/** The 6-digit code from the newest verification email opens the session. Five wrong tries burn that code. */
export async function verifyEmailBinding(token: string, codeRaw: string, meta: Meta): Promise<{ redirectTo: string }> {
  const code = codeRaw.replace(/\s/g, "");
  if (!Code.safeParse(code).success) throw new HttpError(400, "INVALID_CODE");
  const { db } = ctx();
  const userId = await db.transaction().execute(async (trx) => {
    const b = await loadBinding(trx, token);
    const v = await trx
      .selectFrom("email_verification_tokens")
      .select(["id", "email", "code_hash", "code_attempts"])
      .where("user_id", "=", b.user_id)
      .where("used_at", "is", null)
      .where("expires_at", ">", new Date())
      .where("code_expires_at", ">", new Date())
      .where("code_attempts", "<", VERIFY_CODE_MAX_ATTEMPTS)
      .where("code_hash", "is not", null)
      .orderBy("created_at", "desc")
      .forUpdate()
      .executeTakeFirst();
    if (!v) throw new HttpError(400, "CODE_EXPIRED");
    // The retired primary of a registrar-recovered account can never be verified again (same rule as the link)
    if (v.email.toLowerCase() === b.email.toLowerCase() && !deliverable(b)) throw new HttpError(400, "CODE_EXPIRED");
    if (!v.code_hash?.equals(verificationCodeHash(v.id, code))) {
      await trx.updateTable("email_verification_tokens").set({ code_attempts: v.code_attempts + 1 }).where("id", "=", v.id).execute();
      return null;
    }
    await completeEmailVerification(trx, { id: v.id, user_id: b.user_id, token_email: v.email, user_email: b.email, created_at: b.created_at, legal_full_name_th: b.legal_full_name_th });
    await trx.updateTable("email_binding_tokens").set({ used_at: new Date() }).where("user_id", "=", b.user_id).where("used_at", "is", null).execute();
    return b.user_id;
  });
  if (!userId) throw new HttpError(400, "INVALID_CODE");
  await createSession(userId, meta);
  await audit(db, { action: "auth.login", userId, ip: meta.ip, userAgent: meta.userAgent, details: { method: "password", emailBound: true } });
  return { redirectTo: "/" };
}
