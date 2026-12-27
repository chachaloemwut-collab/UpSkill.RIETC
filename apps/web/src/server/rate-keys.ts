import "server-only";
import { createHash } from "node:crypto";
import { nationalIdDigest } from "@upskill/infra/secret-box";
import { ctx } from "./context";

/** Rate-limit key for an email: hashed so raw addresses never end up in Redis keys */
export function emailKey(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);
}

/**
 * Rate-limit key for a national ID: the keyed digest (same as user_profiles.national_id_hmac), because a plain
 * hash of a 13-digit number could be reversed by trying every number.
 */
export function nationalIdKey(nationalId: string): string {
  return nationalIdDigest(nationalId.replace(/\D/g, ""), ctx().env.SETTINGS_ENCRYPTION_KEY).toString("hex").slice(0, 32);
}
