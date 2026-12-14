import { CERTIFICATE_CODE_RE } from "@upskill/core";
import { ctx } from "@/server/context";
import { audit } from "@/server/audit";
import { HttpError, route } from "@/server/http";
import { retryCertificatePdf } from "@/server/queue";

export const POST = route<never, { code: string }>({ auth: "required", roles: ["admin"] }, async ({ params, user, ip }) => {
  if (!CERTIFICATE_CODE_RE.test(params.code)) throw new HttpError(404, "NOT_FOUND");
  return ctx().db.transaction().execute(async trx => {
    const cert = await trx.selectFrom("certificates").select(["id", "revoked_at", "pdf_failed_at", "pdf_ready_at"])
      .where("certificate_code", "=", params.code).forUpdate().executeTakeFirst();
    if (!cert) throw new HttpError(404, "NOT_FOUND");
    if (cert.revoked_at || cert.pdf_ready_at || !cert.pdf_failed_at || !await retryCertificatePdf(params.code)) {
      throw new HttpError(409, "PDF_NOT_RETRYABLE", "ไฟล์นี้ยังไม่อยู่ในสถานะที่สั่งสร้างใหม่ได้");
    }
    await trx.updateTable("certificates").set({ pdf_failed_at: null, pdf_last_error: null }).where("id", "=", cert.id).execute();
    await audit(trx, { action: "certificate.pdf_retry", userId: user!.id, entityType: "certificate", entityId: cert.id, ip });
    return { ok: true };
  });
});
