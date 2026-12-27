"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { createHmac } from "node:crypto";
import { hashToken } from "@upskill/core";
import { normalizeNationalId } from "@upskill/core/profile";
import { hitRateLimit } from "@upskill/infra/rate-limit";
import { ctx } from "@/server/context";
import { emailKey } from "@/server/rate-keys";
import { states } from "@/lib/recovery";
import { caseByTrackingCode, normalizeTrackingCode, openRecoveryCase, trackingCodeDigest } from "@/server/recovery/intake";

/** code: the short tracking code (AU12). reference + secret: cases opened before 0055 only. */
export type Receipt = { message: string; code?: string; reference?: string; secret?: string };

async function allowed(action: string, subject: string) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
  const { redis } = ctx();
  const windowMs = 15 * 60_000;
  const first = await hitRateLimit(redis, { name: "recover:" + action + ":ip", limit: 300, windowMs }, ip);
  if (!first.allowed) return false;
  return (await hitRateLimit(redis, { name: "recover:" + action, limit: 12, windowMs }, emailKey(subject))).allowed;
}

export async function requestHelp(_: Receipt, form: FormData): Promise<Receipt> {
  if (process.env.RECOVERY_CASE_INTAKE === "off") return {message:"ขณะนี้พักรับเรื่องออนไลน์ กรุณาติดต่อทะเบียนที่วิทยาลัย หรือติดตามเรื่องเดิมด้านล่าง"};
  const category = z.enum(["email","identity","duplicate","google","locked"]).safeParse(form.get("category"));
  const contact = z.union([z.email(), z.string().regex(/^0[0-9]{8,9}$/)]).safeParse(String(form.get("contact") ?? "").trim());
  if (!category.success || !contact.success || contact.data.length > 254) return { message: "กรุณาเลือกปัญหาและกรอกอีเมลหรือเบอร์โทรศัพท์ที่ติดต่อได้" };
  const fullName = String(form.get("fullName") ?? "").replace(/\s+/g, " ").trim();
  if (fullName.length < 3 || fullName.length > 200) return { message: "กรุณากรอกชื่อและนามสกุลตามที่ใช้สมัครเรียน" };
  const rawId = String(form.get("nationalId") ?? "").trim();
  const nationalId = rawId ? normalizeNationalId(rawId) : null;
  if (rawId && !nationalId) return { message: "เลขประจำตัวประชาชนไม่ถูกต้อง ตรวจสอบให้ครบ 13 หลัก หรือเว้นว่างไว้" };
  if (!(await allowed("open", contact.data))) return { message: "ส่งคำขอหลายครั้ง กรุณาลองอีกครั้งใน 15 นาที" };
  const { env } = ctx();
  const key = z.string().regex(/^[A-Za-z0-9_-]{43}$/).safeParse(form.get("requestKey"));
  if (!key.success) return { message: "กรุณาเปิดแบบฟอร์มอีกครั้ง" };
  const seed = createHmac("sha256",env.SETTINGS_ENCRYPTION_KEY).update(JSON.stringify(["recovery-receipt",key.data,category.data,contact.data,fullName,nationalId ?? ""])).digest("base64url");
  const opened = await openRecoveryCase({ seed, category: category.data, contact: contact.data, fullName, nationalId });
  return { message: "รับเรื่องแล้ว โปรดจดรหัสติดตามไว้ ใช้ดูสถานะและแจ้งเจ้าหน้าที่เมื่อติดต่อกลับ เจ้าหน้าที่จะติดต่อเพื่อตรวจสอบตัวตน", code: opened.code };
}

export async function trackHelp(_: Receipt, form: FormData): Promise<Receipt> {
  const absent = { message: "ไม่พบเรื่องที่ตรงกับรหัสติดตาม" };
  const code = normalizeTrackingCode(String(form.get("code") ?? ""));
  if (code) {
    if (!(await allowed("track", trackingCodeDigest(code).toString("hex")))) return { message: "กรุณาลองอีกครั้งใน 15 นาที" };
    const row = await caseByTrackingCode(code);
    return row ? { message: stateOf(row) } : absent;
  }
  // Cases opened before the short code (0055): case number + long tracking code
  const reference = z.uuid().safeParse(form.get("reference"));
  const secret = z.string().trim().min(32).max(128).safeParse(form.get("secret"));
  if (!reference.success || !secret.success) return absent;
  if (!(await allowed("track", hashToken(secret.data).toString("hex")))) return { message: "กรุณาลองอีกครั้งใน 15 นาที" };
  const row = await ctx().db.selectFrom("recovery_cases").select(["status","issued_until"]).where("id", "=", reference.data)
    .where("tracking_hash", "=", hashToken(secret.data).toString("hex")).executeTakeFirst();
  return row ? { message: stateOf(row) } : absent;
}

function stateOf(row: { status: string; issued_until: Date | null }) {
  return states[row.status === "issued" && row.issued_until && row.issued_until <= new Date() ? "expired" : row.status]!;
}
