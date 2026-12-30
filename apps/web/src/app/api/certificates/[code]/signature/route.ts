import { HttpError, route } from "@/server/http";
import { readCertificateSignature } from "@/server/certificates/signature.service";

/** Signature printed on an issued certificate, for its owner's in-app preview (owner or admin only). Supports ?slot=<id> or ?index=0..2. */
export const GET = route<never, { code: string }>({ auth: "required" }, async ({ req, params, user }) => {
  const sp = new URL(req.url).searchParams;
  const slot = sp.get("slot");
  const idxRaw = sp.get("index");
  const index = idxRaw !== null && /^[0-2]$/.test(idxRaw) ? Number(idxRaw) : 0;
  const img = await readCertificateSignature(user!, params.code, { slot, index });
  if (!img) throw new HttpError(404, "NOT_FOUND");
  return new Response(new Uint8Array(img.bytes), { headers: { "Content-Type": img.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
});
