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
import { addEmailToOutbox, enqueueOwnerAlert } from "../email/outbox.service";
import { PG, pgErrorCode, type Database, type Tx } from "@upskill/db";
import { revokeAllSessions } from "../auth/session";
import { emailKey } from "../rate-keys";

type Executor = Database | Tx;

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
  // AU16 for AU8: how the owner was reached (the last 2 digits of a number on file only), next to the proof method
  await audit(db, { action: "auth.password_reset_link_created", userId: adminId, entityType: "user", entityId: user.id, ip: meta.ip, ...(proof ? { details: { proof, ...(await contactRecord(user.id, proof)) } } : {}) });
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
    details: { generated: !input.password?.trim(), verifiedEmail: false, ...(input.proof ? { proof: input.proof, ...(await contactRecord(user.id, input.proof)) } : {}) },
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

/** AU16: the channel the admin used to reach the owner, as recorded in the audit log (never the full number) */
const CONTACT_OF: Record<ProofMethod, "in_person" | "video_call" | "profile_phone" | "guardian_phone"> = {
  in_person_id_card: "in_person",
  video_call_id_card: "video_call",
  callback_profile_phone: "profile_phone",
  callback_guardian_phone: "guardian_phone",
};

async function contactRecord(userId: string, proof: ProofMethod) {
  const channel = CONTACT_OF[proof];
  if (channel !== "profile_phone" && channel !== "guardian_phone") return { contactChannel: channel };
  const profile = await ctx().db.selectFrom("user_profiles").select(["phone", "guardian_phone"]).where("user_id", "=", userId).executeTakeFirst();
  const phone = channel === "profile_phone" ? profile?.phone : profile?.guardian_phone;
  // The last 2 digits tell an auditor which number on file was called, without copying the number into the log
  return { contactChannel: channel, phoneOnFile: Boolean(phone), ...(phone ? { phoneEnding: phone.slice(-2) } : {}) };
}

/** AU16: an admin hit the email-change limit. The owner hears about it (once a day per admin) and it is audited. */
async function reportEmailChangeLimit(adminId: string, targetId: string, meta: Meta) {
  const { db, env } = ctx();
  const admin = await db.selectFrom("users").select(["username", "email"]).where("id", "=", adminId).executeTakeFirst();
  const day = new Date().toISOString().slice(0, 10);
  await enqueueOwnerAlert(
    db,
    "แอดมินเปลี่ยนอีเมลสมาชิกเกินจำนวนที่กำหนด",
    `ผู้ดูแล ${admin?.username ?? maskEmail(admin?.email ?? "")} เปลี่ยนอีเมลสมาชิกครบ ${RATE_LIMITS.adminEmailChangePerAdmin.limit} ครั้งใน 24 ชั่วโมงและพยายามเปลี่ยนเพิ่ม กรุณาตรวจประวัติการดำเนินการ`,
    `admin-email-limit:${adminId}:${day}`,
    env.APP_ORIGIN,
    `/admin/users/${targetId}`,
  ).catch(() => undefined);
  await audit(db, { action: "user.email_change_rate_limited", userId: adminId, entityType: "user", entityId: targetId, ip: meta.ip, details: { limit: RATE_LIMITS.adminEmailChangePerAdmin.limit } });
}

/** AU15: off by default (handbook section 14). Only the system owner can switch it, so an admin cannot lift it. */
export async function getEmailChangeApproval(): Promise<{ requireSecondAdmin: boolean }> {
  const row = await ctx().db.selectFrom("system_settings").select("value").where("key", "=", "email_change_approval").executeTakeFirst();
  const value = row?.value as { requireSecondAdmin?: unknown } | undefined;
  return { requireSecondAdmin: value?.requireSecondAdmin === true };
}

export async function updateEmailChangeApproval(actor: { id: string; isSystemOwner: boolean }, requireSecondAdmin: boolean, meta: Meta) {
  if (!actor.isSystemOwner) throw new HttpError(403, "FORBIDDEN", "เฉพาะเจ้าของระบบเปลี่ยนค่านี้ได้");
  const { db } = ctx();
  const value = { requireSecondAdmin };
  await db.insertInto("system_settings").values({ key: "email_change_approval", value, updated_by: actor.id })
    .onConflict((oc) => oc.column("key").doUpdateSet({ value, updated_at: new Date(), updated_by: actor.id })).execute();
  await audit(db, { action: "system.email_change_approval_updated", userId: actor.id, entityType: "system", entityId: "email_change_approval", ip: meta.ip, details: value });
  return value;
}

function checkedEmail(raw: string) {
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || email.endsWith(".invalid")) throw new HttpError(400, "INVALID_EMAIL");
  return email;
}

async function emailTaken(db: Executor, email: string, userId: string) {
  return Boolean(
    await db.selectFrom("users").select("id").where("email", "=", email).where("id", "!=", userId).executeTakeFirst()
    ?? await db.selectFrom("user_emails").select("id").where("email", "=", email).where("user_id", "!=", userId).executeTakeFirst(),
  );
}

const EMAIL_CHANGE_REQUEST_TTL_MS = 24 * 60 * 60_000;

/**
 * For a member who remembers nothing and cannot open the old mailbox: after checking the owner's identity outside
 * the system (see PROOF_METHODS), the admin sets the address the owner gives them. The admin never verifies it and
 * never learns a password: the system sends one link to the new address that proves it and sets a new password.
 * The old address is told about the change, every device is signed out, and every outstanding link dies.
 * When the owner turned on "second admin approval" (AU15) the change waits for another admin instead.
 */
export async function adminChangeEmail(adminId: string, userId: string, input: { email: string; proof: ProofMethod }, meta: Meta) {
  const { db, redis } = ctx();
  const user = await loadTarget(adminId, userId);
  await requireDirectHandover(adminId, userId, input.proof);
  await requireOutboundEmail();
  const email = checkedEmail(input.email);
  if (email === user.email.toLowerCase()) throw new HttpError(409, "EMAIL_UNCHANGED", "อีเมลนี้เป็นอีเมลของบัญชีอยู่แล้ว ใช้การส่งลิงก์แทน");
  const limit = await hitRateLimit(redis, RATE_LIMITS.adminEmailChangePerAdmin, adminId);
  if (!limit.allowed) {
    await reportEmailChangeLimit(adminId, user.id, meta);
    throw new HttpError(429, "RATE_LIMITED", undefined, { "Retry-After": String(limit.retryAfterSec) });
  }
  const contact = await contactRecord(user.id, input.proof);
  if (!(await getEmailChangeApproval()).requireSecondAdmin) {
    return { pending: false as const, ...(await applyEmailChange(adminId, user, email, input.proof, contact, meta)) };
  }
  if (await emailTaken(db, email, user.id)) throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "อีเมลนี้ถูกใช้งานในระบบแล้ว");
  const expiresAt = new Date(Date.now() + EMAIL_CHANGE_REQUEST_TTL_MS);
  let requestId: string;
  try {
    requestId = (await db.insertInto("email_change_requests")
      .values({ user_id: user.id, new_email: email, proof_method: input.proof, requested_by: adminId, expires_at: expiresAt })
      .returning("id").executeTakeFirstOrThrow()).id;
  } catch (error) {
    if (pgErrorCode(error) === PG.UNIQUE_VIOLATION) throw new HttpError(409, "EMAIL_CHANGE_PENDING", "บัญชีนี้มีคำขอเปลี่ยนอีเมลที่รออนุมัติอยู่แล้ว");
    throw error;
  }
  await audit(db, { action: "user.email_change_requested", userId: adminId, entityType: "user", entityId: user.id, ip: meta.ip, details: { requestId, to: maskEmail(email), proof: input.proof, ...contact } });
  return { pending: true as const, requestId, sentTo: maskEmail(email), expiresAt: expiresAt.toISOString() };
}

type Target = Awaited<ReturnType<typeof loadTarget>>;

async function applyEmailChange(adminId: string, user: Target, email: string, proof: ProofMethod, contact: Record<string, unknown>, meta: Meta, approval?: { requestId: string; approvedBy: string }) {
  const { db, env } = ctx();
  const oldEmail = user.email;
  const token = generateToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + EMAIL_CHANGE_TTL_MS);
  await db.transaction().execute(async (trx) => {
    if (approval) {
      // Claim the request in the same transaction, so two approvers cannot both apply it
      const claimed = await trx.updateTable("email_change_requests").set({ status: "approved", decided_by: approval.approvedBy, decided_at: now })
        .where("id", "=", approval.requestId).where("status", "=", "pending").where("expires_at", ">", now).where("requested_by", "!=", approval.approvedBy)
        .returning("id").executeTakeFirst();
      if (!claimed) throw new HttpError(409, "EMAIL_CHANGE_REQUEST_CLOSED", "คำขอนี้ถูกดำเนินการไปแล้วหรือหมดอายุ");
    }
    if (await emailTaken(trx, email, user.id)) throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "อีเมลนี้ถูกใช้งานในระบบแล้ว");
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
    userId: approval?.approvedBy ?? adminId,
    entityType: "user",
    entityId: user.id,
    ip: meta.ip,
    details: { from: maskEmail(oldEmail), to: maskEmail(email), proof, ...contact, ...(approval ? { requestedBy: adminId, approvedBy: approval.approvedBy, requestId: approval.requestId } : {}) },
  });
  return { sentTo: maskEmail(email), expiresAt: expiresAt.toISOString() };
}

/** AU15: another admin approves a waiting email change; only then the account changes and the link goes out. */
export async function approveEmailChangeRequest(approverId: string, requestId: string, meta: Meta) {
  const { db } = ctx();
  const request = await db.selectFrom("email_change_requests").selectAll().where("id", "=", requestId).executeTakeFirst();
  if (!request) throw new HttpError(404, "NOT_FOUND");
  if (request.requested_by === approverId) throw new HttpError(409, "SECOND_ADMIN_REQUIRED", "ผู้อนุมัติต้องเป็นผู้ดูแลคนอื่น ไม่ใช่ผู้ขอเปลี่ยน");
  if (request.status !== "pending") throw new HttpError(409, "EMAIL_CHANGE_REQUEST_CLOSED", "คำขอนี้ถูกดำเนินการไปแล้ว");
  if (request.expires_at <= new Date()) {
    await db.updateTable("email_change_requests").set({ status: "expired", decided_at: new Date() }).where("id", "=", requestId).where("status", "=", "pending").execute();
    throw new HttpError(409, "EMAIL_CHANGE_REQUEST_CLOSED", "คำขอนี้หมดอายุแล้ว กรุณาให้ผู้ดูแลส่งคำขอใหม่");
  }
  const proof = request.proof_method as ProofMethod;
  const user = await loadTarget(approverId, request.user_id);
  // The approver applies the same rules as a direct change, with the proof the requester recorded
  await requireDirectHandover(approverId, request.user_id, proof);
  await requireOutboundEmail();
  const contact = await contactRecord(user.id, proof);
  return applyEmailChange(request.requested_by, user, request.new_email.toLowerCase(), proof, contact, meta, { requestId, approvedBy: approverId });
}

/** The requester withdraws (cancelled) or another admin turns it down (rejected). Nothing on the account changes. */
export async function closeEmailChangeRequest(adminId: string, requestId: string, meta: Meta) {
  const { db } = ctx();
  const assigned = await db.selectFrom("recovery_staff").select("duty").where("user_id", "=", adminId).executeTakeFirst();
  if (assigned?.duty === "auditor") throw new HttpError(403, "FORBIDDEN");
  const request = await db.selectFrom("email_change_requests").select(["user_id", "requested_by"]).where("id", "=", requestId).executeTakeFirst();
  if (!request) throw new HttpError(404, "NOT_FOUND");
  const own = request.requested_by === adminId;
  const closed = await db.updateTable("email_change_requests")
    .set({ status: own ? "cancelled" : "rejected", decided_at: new Date(), ...(own ? {} : { decided_by: adminId }) })
    .where("id", "=", requestId).where("status", "=", "pending").returning("id").executeTakeFirst();
  if (!closed) throw new HttpError(409, "EMAIL_CHANGE_REQUEST_CLOSED", "คำขอนี้ถูกดำเนินการไปแล้ว");
  await audit(db, { action: own ? "user.email_change_cancelled" : "user.email_change_rejected", userId: adminId, entityType: "user", entityId: request.user_id, ip: meta.ip, details: { requestId } });
}

/** Waiting requests for the admin members page (the new address masked) */
export async function listEmailChangeRequests() {
  const rows = await ctx().db.selectFrom("email_change_requests as r")
    .innerJoin("users as u", "u.id", "r.user_id")
    .innerJoin("users as a", "a.id", "r.requested_by")
    .select(["r.id", "r.user_id", "r.new_email", "r.proof_method", "r.requested_by", "r.created_at", "r.expires_at", "u.username as target_username", "a.username as requester_username"])
    .where("r.status", "=", "pending").where("r.expires_at", ">", new Date())
    .orderBy("r.created_at", "asc").limit(50).execute();
  return rows.map((r) => ({
    id: r.id, userId: r.user_id, newEmail: maskEmail(r.new_email), proof: r.proof_method, requestedBy: r.requested_by,
    requester: r.requester_username, target: r.target_username, createdAt: r.created_at.toISOString(), expiresAt: r.expires_at.toISOString(),
  }));
}
