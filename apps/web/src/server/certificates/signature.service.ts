/**
 * Per-course signatures on certificates (admin only), supporting 1–3 co-signers per course.
 * Each image is stored content-addressed in the certificate storage, the course points at it
 * in `credential_signers` (with slot 1 also synced to legacy `credential_signature_key`), and every
 * certificate snapshots the active signers at issue time (issue.service.ts), so replacing or removing
 * a signature never changes an issued certificate.
 * A signer is printed only when the course switch is on AND both a name and a signature image exist.
 */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { CERTIFICATE_CODE_RE } from "@upskill/core";
import { MAX_COURSE_SIGNERS, parseCourseSigners, type CourseSignerConfig } from "@upskill/core/certificate-patterns";
import { createSignatureStorage } from "@upskill/infra/storage";
import { ctx } from "../context";
import { audit } from "../audit";
import { HttpError } from "../http";
import type { CurrentUser } from "../auth/session";

export const SIGNATURE_MAX_BYTES = 1024 * 1024;

const SLOT_ID_RE = /^[a-zA-Z0-9_-]{1,40}$/;

function parseSlotId(raw?: string | null): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  const s = raw.trim();
  if (!SLOT_ID_RE.test(s)) throw new HttpError(400, "INVALID_SLOT", "รหัสช่องลายเซ็นไม่ถูกต้อง");
  return s;
}

function sniffImage(bytes: Uint8Array): "png" | "jpg" | null {
  const b = (i: number) => bytes[i] ?? -1;
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47 && b(4) === 0x0d && b(5) === 0x0a && b(6) === 0x1a && b(7) === 0x0a) return "png";
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "jpg";
  return null;
}

async function loadCourse(courseId: string) {
  const c = await ctx()
    .db.selectFrom("courses")
    .select([
      "id",
      "credential_signature_key",
      "credential_show_signer",
      "credential_signer_name",
      "credential_signer_title",
      "credential_signers",
    ])
    .where("id", "=", courseId)
    .executeTakeFirst();
  if (!c) throw new HttpError(404, "NOT_FOUND");
  return c;
}

function currentSignersOf(c: Awaited<ReturnType<typeof loadCourse>>): CourseSignerConfig[] {
  const list = parseCourseSigners(c.credential_signers, {
    name: c.credential_signer_name,
    title: c.credential_signer_title,
    signatureKey: c.credential_signature_key,
  });
  // Keep legacy column updates (e.g. direct SQL or single-signer forms) reflected on slot 0 when empty
  if (list.length > 0 && !list[0]!.name.trim() && c.credential_signer_name?.trim()) {
    list[0] = { ...list[0]!, name: c.credential_signer_name.trim() };
  }
  if (list.length > 0 && !list[0]!.title && c.credential_signer_title?.trim()) {
    list[0] = { ...list[0]!, title: c.credential_signer_title.trim() };
  }
  return list;
}

function legacyColumnsFrom(signers: CourseSignerConfig[]) {
  const primary = signers.find((s) => s.signature_key && s.name.trim()) ?? signers[0];
  return {
    credential_signature_key: primary?.signature_key ?? null,
    credential_signer_name: primary?.name?.trim() ? primary.name.trim() : null,
    credential_signer_title: primary?.title?.trim() ? primary.title.trim() : null,
  };
}

export async function uploadCourseSignature(
  admin: CurrentUser,
  courseId: string,
  bytes: Uint8Array,
  meta: { ip: string },
  rawSlotId?: string | null,
) {
  const { db, env } = ctx();
  const c = await loadCourse(courseId);
  const slotId = parseSlotId(rawSlotId);
  if (bytes.byteLength === 0) throw new HttpError(400, "EMPTY_FILE", "ไฟล์ว่างเปล่า");
  if (bytes.byteLength > SIGNATURE_MAX_BYTES) throw new HttpError(413, "FILE_TOO_LARGE", "ไฟล์ลายเซ็นต้องไม่เกิน 1 MB");
  const ext = sniffImage(bytes);
  if (!ext) throw new HttpError(415, "UNSUPPORTED_FILE", "รองรับเฉพาะไฟล์ PNG (แนะนำพื้นหลังโปร่งใส) หรือ JPG");
  const key = `${createHash("sha256").update(bytes).digest("hex")}.${ext}`;
  await createSignatureStorage(env).save(key, bytes, ext === "png" ? "image/png" : "image/jpeg");

  const signers = currentSignersOf(c);
  const targetIdx = slotId ? signers.findIndex((s) => s.id === slotId) : signers.length > 0 ? 0 : -1;
  let activeSlotId: string;
  if (targetIdx >= 0) {
    signers[targetIdx] = { ...signers[targetIdx]!, signature_key: key };
    activeSlotId = signers[targetIdx]!.id;
  } else {
    if (signers.length >= MAX_COURSE_SIGNERS) {
      throw new HttpError(400, "MAX_SIGNERS_EXCEEDED", `รองรับผู้ลงนามสูงสุด ${MAX_COURSE_SIGNERS} คนต่อหลักสูตร`);
    }
    activeSlotId = slotId ?? `signer-${signers.length + 1}`;
    signers.push({
      id: activeSlotId,
      name: signers.length === 0 ? c.credential_signer_name?.trim() ?? "" : "",
      title: signers.length === 0 ? c.credential_signer_title?.trim() || null : null,
      signature_key: key,
    });
  }

  const legacy = legacyColumnsFrom(signers);
  await db
    .updateTable("courses")
    .set({
      ...legacy,
      credential_signers: JSON.stringify(signers),
      updated_at: new Date(),
    })
    .where("id", "=", courseId)
    .execute();
  await audit(db, {
    action: "course.signature_uploaded",
    userId: admin.id,
    entityType: "course",
    entityId: courseId,
    ip: meta.ip,
    details: { key, slotId: activeSlotId },
  });
  return { hasSignature: true, slotId: activeSlotId, signers };
}

/** Detach one signature image (the file stays: issued certificates may reference it). Turns switch off if none remain printable. */
export async function removeCourseSignature(
  admin: CurrentUser,
  courseId: string,
  meta: { ip: string },
  rawSlotId?: string | null,
) {
  const { db } = ctx();
  const c = await loadCourse(courseId);
  const slotId = parseSlotId(rawSlotId);
  const signers = currentSignersOf(c);
  const targetIdx = slotId ? signers.findIndex((s) => s.id === slotId) : 0;
  if (targetIdx >= 0 && signers[targetIdx]) {
    signers[targetIdx] = { ...signers[targetIdx]!, signature_key: null };
  }

  const hasPrintable = signers.some((s) => s.signature_key && s.name.trim());
  const nextShow = hasPrintable ? c.credential_show_signer : false;
  const legacy = legacyColumnsFrom(signers);
  await db
    .updateTable("courses")
    .set({
      ...legacy,
      credential_signers: JSON.stringify(signers),
      credential_show_signer: nextShow,
      updated_at: new Date(),
    })
    .where("id", "=", courseId)
    .execute();
  await audit(db, {
    action: "course.signature_removed",
    userId: admin.id,
    entityType: "course",
    entityId: courseId,
    ip: meta.ip,
    details: { slotId: slotId ?? signers[0]?.id ?? "signer-1" },
  });
  return { hasSignature: signers.some((s) => !!s.signature_key), showSigner: nextShow, signers };
}

/**
 * Update per-course signer roster (names, titles, ordering, adding/removing slots up to MAX_COURSE_SIGNERS).
 * Existing signature_keys are preserved strictly from the DB by slot id so clients cannot inject arbitrary storage keys.
 */
export async function saveCourseSigners(
  admin: CurrentUser,
  courseId: string,
  items: Array<{ id?: string; name: string; title?: string | null }>,
  meta: { ip: string },
) {
  const { db } = ctx();
  const c = await loadCourse(courseId);
  if (items.length > MAX_COURSE_SIGNERS) {
    throw new HttpError(400, "MAX_SIGNERS_EXCEEDED", `รองรับผู้ลงนามสูงสุด ${MAX_COURSE_SIGNERS} คนต่อหลักสูตร`);
  }

  const existingById = new Map(currentSignersOf(c).map((s) => [s.id, s]));
  const seen = new Set<string>();
  const next: CourseSignerConfig[] = [];
  for (const item of items) {
    const cleanId = item.id && SLOT_ID_RE.test(item.id.trim()) && !seen.has(item.id.trim())
      ? item.id.trim()
      : `signer-${randomBytes(4).toString("hex")}`;
    seen.add(cleanId);
    const prev = existingById.get(cleanId);
    next.push({
      id: cleanId,
      name: item.name.trim().slice(0, 255),
      title: item.title?.trim() ? item.title.trim().slice(0, 255) : null,
      signature_key: prev?.signature_key ?? null,
    });
  }

  const hasPrintable = next.some((s) => s.signature_key && s.name.trim());
  const nextShow = hasPrintable ? c.credential_show_signer : false;
  const legacy = legacyColumnsFrom(next);
  await db
    .updateTable("courses")
    .set({
      ...legacy,
      credential_signers: JSON.stringify(next),
      credential_show_signer: nextShow,
      updated_at: new Date(),
    })
    .where("id", "=", courseId)
    .execute();
  await audit(db, {
    action: "course.signers_updated",
    userId: admin.id,
    entityType: "course",
    entityId: courseId,
    ip: meta.ip,
    details: { count: next.length, withSignature: next.filter((s) => !!s.signature_key).length },
  });
  return { signers: next, showSigner: nextShow };
}

export async function setCourseSignerShown(admin: CurrentUser, courseId: string, show: boolean, meta: { ip: string }) {
  const { db } = ctx();
  const c = await loadCourse(courseId);
  const signers = currentSignersOf(c);
  const hasAnySignature = signers.some((s) => !!s.signature_key);
  const hasPrintable = signers.some((s) => !!s.signature_key && !!s.name.trim());
  if (show && !hasAnySignature) throw new HttpError(409, "NO_SIGNATURE", "อัปโหลดลายเซ็นอย่างน้อย 1 รายก่อน จึงจะเปิดการแสดงผู้ลงนามได้");
  if (show && !hasPrintable) throw new HttpError(409, "NO_SIGNER_NAME", "กรอกชื่อผู้ลงนามให้ครบคู่กับไฟล์ลายเซ็นก่อน");
  await db.updateTable("courses").set({ credential_show_signer: show, updated_at: new Date() }).where("id", "=", courseId).execute();
  await audit(db, { action: "course.signer_toggled", userId: admin.id, entityType: "course", entityId: courseId, ip: meta.ip, details: { show } });
  return { showSigner: show };
}

async function readImage(key: string | null) {
  if (!key) return null;
  const bytes = await createSignatureStorage(ctx().env).read(key);
  return bytes ? { bytes, contentType: key.endsWith(".png") ? "image/png" : "image/jpeg" } : null;
}

/** Current course signature for the admin's preview (optional slotId; defaults to slot 1 / primary). */
export async function readCourseSignature(courseId: string, rawSlotId?: string | null) {
  const c = await loadCourse(courseId);
  const slotId = parseSlotId(rawSlotId);
  const signers = currentSignersOf(c);
  const target = slotId ? signers.find((s) => s.id === slotId) : signers.find((s) => !!s.signature_key) ?? signers[0];
  return readImage(target?.signature_key ?? null);
}

/** Signature printed on an issued certificate: owner or admin only (supports ?slot=<id> or ?index=0|1|2). */
export async function readCertificateSignature(user: CurrentUser, rawCode: string, opts?: { slot?: string | null; index?: number }) {
  const code = rawCode.trim().toUpperCase();
  if (!CERTIFICATE_CODE_RE.test(code)) throw new HttpError(404, "NOT_FOUND");
  const c = await ctx()
    .db.selectFrom("certificates")
    .select(["user_id", "signature_key_snapshot", "signers_snapshot", "instructor_name_snapshot", "signer_title_snapshot"])
    .where("certificate_code", "=", code)
    .executeTakeFirst();
  if (!c || (c.user_id !== user.id && user.role !== "admin")) throw new HttpError(404, "NOT_FOUND");
  const signers = parseCourseSigners(c.signers_snapshot, {
    name: c.instructor_name_snapshot,
    title: c.signer_title_snapshot,
    signatureKey: c.signature_key_snapshot,
  });
  const slotId = parseSlotId(opts?.slot);
  const target = slotId
    ? signers.find((s) => s.id === slotId)
    : signers[opts?.index ?? 0];
  return readImage(target?.signature_key ?? null);
}
