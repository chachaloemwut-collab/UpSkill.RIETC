/**
 * Account recovery intake (AU12, AU13): what the public help form keeps and how a learner tracks a case.
 *
 * - The full name and national ID are kept the way user_profiles keeps them: AES-256-GCM ciphertext, plus a
 *   keyed digest (to point staff at the matching account) and the last 4 digits (display). Never in clear,
 *   never logged. The national ID only helps staff FIND the account; identity is still checked outside the
 *   system before anything is handed over (docs/ACCOUNT_RECOVERY_OPERATIONS.md).
 * - The tracking code is 8 characters from an alphabet without look-alikes (0/O, 1/I/L, 2/Z, 5/S, 8/B), shown
 *   as XXXX-XXXX so it can be read out on the phone. Only its keyed digest is stored. It is derived from the
 *   request key, so pressing "send" twice gives the same case and the same code.
 * - Cases opened before 0055 keep their case number + 43-character code (tracking_hash) and stay trackable.
 */
import "server-only";
import { createHmac, hkdfSync } from "node:crypto";
import { PG, pgErrorCode } from "@upskill/db";
import { encryptSettingSecret, nationalIdDigest } from "@upskill/infra/secret-box";
import { ctx } from "../context";
import { enqueueAdminAlert } from "../email/outbox.service";

export const TRACKING_ALPHABET = "ACDEFGHJKMNPQRTUVWXY34679";
const CODE_LENGTH = 8;

function macKey(label: string) {
  return Buffer.from(hkdfSync("sha256", Buffer.from(ctx().env.SETTINGS_ENCRYPTION_KEY, "base64url"), Buffer.alloc(0), label, 32));
}

/** XXXX-XXXX from a seed (deterministic), for display */
export function trackingCodeFrom(seed: string, attempt: number): string {
  const bytes = createHmac("sha256", macKey("upskill:recovery-code-seed:v1")).update(`${attempt}:${seed}`).digest();
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += TRACKING_ALPHABET[bytes[i]! % TRACKING_ALPHABET.length];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** What the learner typed (any case, spaces or dashes) → canonical code, or null when it cannot be one */
export function normalizeTrackingCode(raw: string): string | null {
  const plain = raw.toUpperCase().replace(/[\s-]/g, "");
  if (plain.length !== CODE_LENGTH || [...plain].some((c) => !TRACKING_ALPHABET.includes(c))) return null;
  return `${plain.slice(0, 4)}-${plain.slice(4)}`;
}

export function trackingCodeDigest(code: string): Buffer {
  return createHmac("sha256", macKey("upskill:recovery-code:v1")).update(code).digest();
}

export type IntakeInput = {
  seed: string; // HMAC of the request key and the answers (same as the pre-0055 receipt secret)
  category: string;
  contact: string;
  fullName: string;
  nationalId: string | null; // already normalized (13 digits, check digit ok)
};

/** Opens (or finds, on a repeated submit) the case. Returns the case id and the code to show once. */
export async function openRecoveryCase(input: IntakeInput): Promise<{ id: string; code: string; created: boolean }> {
  const { db, env } = ctx();
  const key = env.SETTINGS_ENCRYPTION_KEY;
  const trackingHash = "code:" + createHmac("sha256", macKey("upskill:recovery-request:v1")).update(input.seed).digest("hex");
  const existing = await db.selectFrom("recovery_cases").select(["id", "tracking_code_hash"]).where("tracking_hash", "=", trackingHash).executeTakeFirst();
  if (existing) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = trackingCodeFrom(input.seed, attempt);
      if (existing.tracking_code_hash?.equals(trackingCodeDigest(code))) return { id: existing.id, code, created: false };
    }
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = trackingCodeFrom(input.seed, attempt);
    try {
      const row = await db.insertInto("recovery_cases").values({
        tracking_hash: trackingHash,
        tracking_code_hash: trackingCodeDigest(code),
        category: input.category,
        contact: encryptSettingSecret(input.contact, key),
        identifier: "",
        full_name_encrypted: encryptSettingSecret(input.fullName, key),
        ...(input.nationalId ? {
          national_id_encrypted: encryptSettingSecret(input.nationalId, key),
          national_id_hmac: nationalIdDigest(input.nationalId, key),
          national_id_last4: input.nationalId.slice(-4),
        } : {}),
      }).returning("id").executeTakeFirstOrThrow();
      // The case is already saved: a failed alert must not turn the learner's receipt into an error
      await alertNewCase().catch(() => undefined);
      return { id: row.id, code, created: true };
    } catch (error) {
      if (pgErrorCode(error) !== PG.UNIQUE_VIOLATION) throw error;
      // Same request sent twice at the same moment: return the case the other request opened
      const raced = await db.selectFrom("recovery_cases").select(["id", "tracking_code_hash"]).where("tracking_hash", "=", trackingHash).executeTakeFirst();
      if (raced?.tracking_code_hash?.equals(trackingCodeDigest(code))) return { id: raced.id, code, created: false };
      // Otherwise the short code is taken by another case: try the next one
    }
  }
  throw new Error("could not allocate a recovery tracking code");
}

/**
 * AU13: tell the admins a case is waiting. One email per admin per hour at most (deduplicated by the hour), so a
 * burst of requests cannot flood their inboxes; the mail never carries the requester's details.
 */
export async function alertNewCase(now = new Date()) {
  const { db, env } = ctx();
  const hour = now.toISOString().slice(0, 13);
  await enqueueAdminAlert(
    db,
    "มีเรื่องขอกู้บัญชีใหม่",
    "มีผู้เรียนแจ้งเรื่องขอกู้บัญชีเข้ามาใหม่ กรุณาเปิดคิวเรื่องกู้บัญชีเพื่อรับดำเนินการ",
    `recovery-new:${hour}`,
    env.APP_ORIGIN,
    "/admin/recovery?pending=1",
  );
}

/** Status lookup by the short code. Only the status leaves the server. */
export async function caseByTrackingCode(code: string) {
  return ctx().db.selectFrom("recovery_cases").select(["status", "issued_until"]).where("tracking_code_hash", "=", trackingCodeDigest(code)).executeTakeFirst();
}
