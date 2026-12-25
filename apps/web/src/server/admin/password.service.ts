import { maskEmail } from "@/lib/mask-email";
import { requireOutboundEmail } from "@/server/admin/email-settings.service";
/**
 * Admin password tools for a live system: every way a member can get back into their account when
 * self-service ("ลืมรหัสผ่าน") is not enough. Rules shared by all actions:
 *  - never on the protected system owner, never on the admin's own account, only on active accounts
 *  - the admin never learns the user's chosen password; temporary passwords must be replaced at next login
 *  - every action is audited against the admin
 */
import "server-only";
import { randomInt } from "node:crypto";
import { generateToken, hashToken } from "@upskill/core";
import { hashPassword, validatePasswordPolicy } from "@upskill/infra/password";
import { RATE_LIMITS, hitRateLimit } from "@upskill/infra/rate-limit";
import { ctx } from "../context";
import { audit } from "../audit";
import { HttpError } from "../http";
import { addEmailToOutbox } from "../email/outbox.service";
import { revokeAllSessions } from "../auth/session";
import { emailKey } from "../rate-keys";

/**
 * How the admin checked that the person asking is the account owner, before handing anything over outside email.
 * Recorded in the audit log (the method only; never a photo or the ID number). Contact goes to what the account
 * already holds (profile phone, guardian phone) or happens in person, never to a number the requester just gave.
 */
export const PROOF_METHODS = ["in_person_id_card", "video_call_id_card", "callback_profile_phone", "callback_guardian_phone"] as const;
export type ProofMethod = (typeof PROOF_METHODS)[number];

const EMAIL_LINK_TTL_MS = 60 * 60_000; // admin-sent email: 1 hour, same as self-service (the email text says so)
const ADMIN_LINK_TTL_MS = 24 * 60 * 60_000; // link handed over by the admin: 24 hours, single use

type Meta = { ip: string };

async function loadTarget(adminId: string, userId: string) {
  const user = await ctx()
    .db.selectFrom("users")
    .select(["id", "email", "username", "status", "is_system_owner", "email_verified_at", "registrar_recovered_at"])
    .where("id", "=", userId)
    .executeTakeFirst();
  if (!user) throw new HttpError(404, "NOT_FOUND");
  if (user.is_system_owner) throw new HttpError(409, "SYSTEM_OWNER_PROTECTED");
  if (user.id === adminId) throw new HttpError(409, "FORBIDDEN", "จัดการรหัสผ่านของบัญชีตัวเองได้ที่หน้าความปลอดภัยของบัญชี");
  if (user.status !== "active") throw new HttpError(409, "USER_NOT_ACTIVE", "เปิดใช้งานบัญชีก่อน จึงจะรีเซ็ตรหัสผ่านได้");
  const assigned = await ctx().db.selectFrom("recovery_staff").select("duty").where("user_id","=",adminId).executeTakeFirst();
  if (assigned?.duty === "auditor") throw new HttpError(403,"FORBIDDEN");
  return user;
}

async function requireDirectHandover(actor: string, target: string, proof?: ProofMethod) {
  const {db} = ctx();
  const [delegated, pending, account] = await Promise.all([
    db.selectFrom("recovery_staff").select("duty").where("user_id","=",actor).executeTakeFirst(),
    db.selectFrom("recovery_cases").select("id").where("target_user_id","=",target).where("status","in",["approval","approved","issued"]).executeTakeFirst(),
    db.selectFrom("users").select(["role","email","email_verified_at","registrar_recovered_at"]).where("id","=",target).executeTakeFirstOrThrow(),
  ]);
  if (account.role === "admin") throw new HttpError(403,"FORBIDDEN","กรุณาประสานเจ้าของระบบสำหรับบัญชีผู้ดูแล");
  if (pending || delegated || process.env.RECOVERY_CASE_ONLY === "on") throw new HttpError(409,"CASE_REQUIRED","กรุณาดำเนินการผ่านเรื่องขอกู้บัญชี");
  // An account without a reachable verified email is exactly the one that needs help; the admin may help directly
  // once they record how they checked the owner's identity.
  const noVerifiedEmail = !account.email_verified_at || account.email.endsWith(".invalid") || account.registrar_recovered_at;
  if (noVerifiedEmail && !proof) throw new HttpError(409,"PROOF_REQUIRED","บัญชีนี้ยังไม่มีอีเมลที่ยืนยันแล้ว กรุณาตรวจตัวตนเจ้าของบัญชีและเลือกวิธีที่ใช้ตรวจก่อน");
}

/** Email the user a reset link. `logout` also signs them out everywhere right away. */
export async function adminSendResetEmail(adminId: string, userId: string, opts: { logout: boolean }, meta: Meta) {
  const { db, env } = ctx();
  const user = await loadTarget(adminId, userId);
  await requireOutboundEmail();
  if ((user.registrar_recovered_at && !user.email_verified_at) || user.email.endsWith(".invalid")) throw new HttpError(409, "NO_EMAIL", "บัญชีนี้ไม่มีอีเมลที่ส่งได้ ใช้การสร้างลิงก์หรือรหัสผ่านชั่วคราวแทน");
  const token = generateToken();
  const expiresAt = new Date(Date.now() + EMAIL_LINK_TTL_MS);
  await db.transaction().execute(async (trx) => {
    const reset = await trx
      .insertInto("password_reset_tokens")
      .values({ user_id: user.id, recipient_email: user.email, token_hash: hashToken(token), reset_method: "email_link", expires_at: expiresAt })
      .returning("id")
      .executeTakeFirstOrThrow();
    await addEmailToOutbox(
      trx,
      { template: "reset-password", to: user.email, link: `${env.APP_ORIGIN}/reset-password?token=${token}` },
      { userId: user.id, deduplicationKey: `reset-password:${reset.id}` },
    );
  });
  if (opts.logout) await revokeAllSessions(user.id, "admin_password_reset");
  await audit(db, { action: "auth.password_reset", userId: adminId, entityType: "user", entityId: user.id, ip: meta.ip, details: { forcedByAdmin: true, via: "email", logout: opts.logout } });
  return { sentTo: maskEmail(user.email), expiresAt: expiresAt.toISOString() };
}

/** A single-use reset link the admin hands over (chat, phone, in person) when email does not reach the user. */
export async function adminCreateResetLink(adminId: string, userId: string, meta: Meta, proof?: ProofMethod) {
  const { db, env } = ctx();
  const user = await loadTarget(adminId, userId);
  const token = generateToken();
  await requireDirectHandover(adminId,userId,proof);
  const expiresAt = new Date(Date.now() + ADMIN_LINK_TTL_MS);
  await db
    .insertInto("password_reset_tokens")
    .values({ user_id: user.id, token_hash: hashToken(token), reset_method: "admin_link", expires_at: expiresAt })
    .execute();
  await audit(db, { action: "auth.password_reset_link_created", userId: adminId, entityType: "user", entityId: user.id, ip: meta.ip, ...(proof ? { details: { proof } } : {}) });
  return { link: `${env.APP_ORIGIN}/reset-password?token=${token}`, expiresAt: expiresAt.toISOString() };
}

// No look-alike characters (0/O, 1/l/I) so it can be read out over the phone
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
export function generateTemporaryPassword(): string {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${group()}-${group()}-${group()}`;
}

/**
 * Set a temporary password the admin gives to the user. The user is signed out everywhere and, at their next
 * login, must choose their own password before any session is created (users.must_change_password).
 */
export async function adminSetTemporaryPassword(
  adminId: string,
  userId: string,
  input: { password?: string | undefined; verifyEmail: boolean; proof?: ProofMethod | undefined },
  meta: Meta,
) {
  const { db } = ctx();
  const user = await loadTarget(adminId, userId);
  await requireDirectHandover(adminId,userId,input.proof);
  if (input.verifyEmail) throw new HttpError(409,"EMAIL_PROOF_REQUIRED","เจ้าของอีเมลต้องยืนยันด้วยตนเอง");
  const password = input.password?.trim() || generateTemporaryPassword();
  const problem = validatePasswordPolicy(password);
  if (problem) throw new HttpError(400, "WEAK_PASSWORD", problem);
  const passwordHash = await hashPassword(password);
  const now = new Date();
  await db.transaction().execute(async (trx) => {
    await trx.updateTable("password_reset_tokens").set({ used_at: now }).where("user_id", "=", user.id).where("used_at", "is", null).execute();
    await trx
      .updateTable("users")
      .set({
        password_hash: passwordHash,
        password_updated_at: now,
        must_change_password: true,
      })
      .where("id", "=", user.id)
      .execute();
    if (!user.email.endsWith(".invalid")) {
      await addEmailToOutbox(trx, { template: "password-changed", to: user.email }, { userId: user.id, deduplicationKey: `password-changed:admin:${user.id}:${now.toISOString()}` });
    }
  });
  await revokeAllSessions(user.id, "admin_temporary_password");
  await clearLoginLimits(user);
  await audit(db, {
    action: "auth.temporary_password_set",
    userId: adminId,
    entityType: "user",
    entityId: user.id,
    ip: meta.ip,
    details: { generated: !input.password?.trim(), verifiedEmail: false, ...(input.proof ? { proof: input.proof } : {}) },
  });
  return { password, loginId: user.username ?? user.email };
}

async function clearLoginLimits(user: { id: string; email: string; username: string | null }) {
  const { db, redis } = ctx();
  const extra = await db.selectFrom("user_emails").select("email").where("user_id", "=", user.id).execute();
  const ids = new Set([user.email, ...(user.username ? [user.username] : []), ...extra.map((e) => e.email)]);
  const keys = [...ids].flatMap((id) => [RATE_LIMITS.loginPerAccount, RATE_LIMITS.forgotPasswordPerAccount].map((r) => `rl:${r.name}:${emailKey(id)}`));
  if (keys.length) await redis.del(...keys);
  return keys.length;
}

/** Clear the per-account login / forgot-password throttles after too many failed attempts. */
export async function adminUnlockLogin(adminId: string, userId: string, meta: Meta) {
  const user = await loadTarget(adminId, userId);
  await clearLoginLimits(user);
  await audit(ctx().db, { action: "auth.login_unlocked", userId: adminId, entityType: "user", entityId: user.id, ip: meta.ip });
  return { ok: true };
}

/** Recent reset activity for the admin user page (never the token itself). */
export async function listPasswordResets(userId: string) {
  return ctx()
    .db.selectFrom("password_reset_tokens")
    .select(["id", "reset_method", "created_at", "expires_at", "used_at"])
    .where("user_id", "=", userId)
    .orderBy("created_at", "desc")
    .limit(10)
    .execute();
}

const EMAIL_CHANGE_TTL_MS = 60 * 60_000;

/**
 * For a member who remembers nothing and cannot open the old mailbox: after checking the owner's identity outside
 * the system (see PROOF_METHODS), the admin sets the address the owner gives them. The admin never verifies it and
 * never learns a password: the system sends one link to the new address that proves it and sets a new password.
 * The old address is told about the change, every device is signed out, and every outstanding link dies.
 */
export async function adminChangeEmail(adminId: string, userId: string, input: { email: string; proof: ProofMethod }, meta: Meta) {
  const { db, env, redis } = ctx();
  const user = await loadTarget(adminId, userId);
  await requireDirectHandover(adminId, userId, input.proof);
  await requireOutboundEmail();
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || email.endsWith(".invalid")) throw new HttpError(400, "INVALID_EMAIL");
  if (email === user.email.toLowerCase()) throw new HttpError(409, "EMAIL_UNCHANGED", "อีเมลนี้เป็นอีเมลของบัญชีอยู่แล้ว ใช้การส่งลิงก์แทน");
  const limit = await hitRateLimit(redis, RATE_LIMITS.adminEmailChangePerAdmin, adminId);
  if (!limit.allowed) throw new HttpError(429, "RATE_LIMITED", undefined, { "Retry-After": String(limit.retryAfterSec) });

  const oldEmail = user.email;
  const token = generateToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + EMAIL_CHANGE_TTL_MS);
  await db.transaction().execute(async (trx) => {
    const taken = await trx.selectFrom("users").select("id").where("email", "=", email).where("id", "!=", user.id).executeTakeFirst()
      ?? await trx.selectFrom("user_emails").select("id").where("email", "=", email).where("user_id", "!=", user.id).executeTakeFirst();
    if (taken) throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "อีเมลนี้ถูกใช้งานในระบบแล้ว");
    // Every outstanding link and code dies first (the email triggers also retire links to the old address)
    await trx.updateTable("password_reset_tokens").set({ used_at: now }).where("user_id", "=", user.id).where("used_at", "is", null).execute();
    await trx.updateTable("email_verification_tokens").set({ used_at: now }).where("user_id", "=", user.id).where("used_at", "is", null).execute();
    await trx.updateTable("email_binding_tokens").set({ used_at: now }).where("user_id", "=", user.id).where("used_at", "is", null).execute();
    // New primary address (unverified until the owner uses the link); the old addresses are removed from the account
    await trx.updateTable("user_emails").set({ is_primary: false }).where("user_id", "=", user.id).where("is_primary", "=", true).execute();
    const own = await trx.selectFrom("user_emails").select("id").where("user_id", "=", user.id).where("email", "=", email).executeTakeFirst();
    if (own) await trx.updateTable("user_emails").set({ is_primary: true, verified_at: null }).where("id", "=", own.id).execute();
    else await trx.insertInto("user_emails").values({ user_id: user.id, email, is_primary: true, verified_at: null }).execute();
    await trx.deleteFrom("user_emails").where("user_id", "=", user.id).where("email", "!=", email).execute();
    await trx.updateTable("users").set({ email, email_verified_at: null, must_change_password: false }).where("id", "=", user.id).execute();
    const reset = await trx
      .insertInto("password_reset_tokens")
      .values({ user_id: user.id, recipient_email: email, token_hash: hashToken(token), reset_method: "admin_email_change", expires_at: expiresAt })
      .returning("id")
      .executeTakeFirstOrThrow();
    await addEmailToOutbox(
      trx,
      { template: "email-change-set-password", to: email, link: `${env.APP_ORIGIN}/reset-password?token=${token}` },
      { userId: user.id, deduplicationKey: `email-change-set-password:${reset.id}` },
    );
    if (!oldEmail.endsWith(".invalid")) {
      await addEmailToOutbox(
        trx,
        { template: "account-email-changed", to: oldEmail, newEmail: maskEmail(email) },
        { userId: user.id, deduplicationKey: `account-email-changed:${reset.id}` },
      );
    }
  });
  await revokeAllSessions(user.id, "admin_email_change");
  await clearLoginLimits({ ...user, email });
  await audit(db, {
    action: "user.email_changed_by_admin",
    userId: adminId,
    entityType: "user",
    entityId: user.id,
    ip: meta.ip,
    details: { from: maskEmail(oldEmail), to: maskEmail(email), proof: input.proof },
  });
  return { sentTo: maskEmail(email), expiresAt: expiresAt.toISOString() };
}
