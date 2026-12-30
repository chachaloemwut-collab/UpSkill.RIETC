"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, PenLine, Plus, Save, Trash2, Upload, UserMinus } from "lucide-react";
import { MAX_COURSE_SIGNERS, parseCourseSigners, type CourseSignerConfig } from "@upskill/core/certificate-patterns";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { Alert, Badge, Button, Card, Input, Switch, useToast } from "@/components/ui";
import { useConfirm } from "@/components/common/ConfirmProvider";

/**
 * Admin-only: per-course multi-signature manager (up to 3 co-signers per course).
 * Each signer has their own name, title, and PNG/JPG signature image stored per course.
 * Signers are printed only when the switch is on AND the signer has both a name and a signature image;
 * the active signers are frozen into each certificate when it is issued.
 */
export function SignatureAdminCard({
  courseId,
  signatureKey,
  showSigner,
  signerName,
  signerTitle,
  credentialSigners,
}: {
  courseId: string;
  signatureKey: string | null;
  showSigner: boolean;
  signerName: string | null;
  signerTitle?: string | null;
  credentialSigners?: unknown;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const parsed = parseCourseSigners(credentialSigners, {
    name: signerName,
    title: signerTitle ?? null,
    signatureKey,
  });
  const initialSigners: CourseSignerConfig[] =
    parsed.length > 0 ? parsed : [{ id: "signer-1", name: signerName?.trim() ?? "", title: signerTitle?.trim() || null, signature_key: signatureKey }];
  const serverSignatureHash = JSON.stringify(initialSigners);
  const [prevServerHash, setPrevServerHash] = useState(serverSignatureHash);
  const [signers, setSigners] = useState<CourseSignerConfig[]>(initialSigners);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const base = `/api/admin/courses/${courseId}`;

  if (prevServerHash !== serverSignatureHash) {
    setPrevServerHash(serverSignatureHash);
    setSigners(initialSigners);
    setDirty(false);
  }

  async function persistRoster(nextList: CourseSignerConfig[], silentSuccess?: boolean) {
    setBusy(true);
    const r = await api<{ signers: CourseSignerConfig[]; showSigner: boolean }>(`${base}/signers`, {
      method: "PUT",
      body: {
        signers: nextList.map((s) => ({
          id: s.id,
          name: s.name.trim(),
          title: s.title?.trim() || null,
        })),
      },
    });
    setBusy(false);
    if (!r.ok) {
      toast({ title: "บันทึกรายชื่อผู้ลงนามไม่สำเร็จ", description: r.message, variant: "destructive" });
      return false;
    }
    setSigners(r.data.signers);
    setDirty(false);
    if (!silentSuccess) toast({ title: "บันทึกรายชื่อผู้ลงนามแล้ว", variant: "success" });
    router.refresh();
    return true;
  }

  async function upload(slotId: string, file: File) {
    if (file.size > 1024 * 1024) return toast({ title: "ไฟล์ลายเซ็นต้องไม่เกิน 1 MB", variant: "destructive" });
    // Persist unsaved name/title changes first so the slot id exists in DB
    if (dirty) {
      const ok = await persistRoster(signers, true);
      if (!ok) return;
    }
    setBusy(true);
    const res = await fetch(`${base}/signature?slot=${encodeURIComponent(slotId)}`, {
      method: "POST",
      body: file,
      headers: { "content-type": file.type || "application/octet-stream" },
    }).catch(() => null);
    setBusy(false);
    const el = fileInputs.current[slotId];
    if (el) el.value = "";
    if (!res?.ok) {
      const data = (await res?.json().catch(() => ({}))) as { error?: string; message?: string } | undefined;
      return toast({ title: "อัปโหลดไม่สำเร็จ", description: errorMessage(data?.error, data?.message), variant: "destructive" });
    }
    toast({
      title: "อัปโหลดลายเซ็นแล้ว",
      description: showSigner ? "มีผลกับเอกสารที่ออกหลังจากนี้" : "เปิดสวิตช์ด้านบนเมื่อพร้อมให้พิมพ์บนเอกสาร",
      variant: "success",
    });
    router.refresh();
  }

  async function removeSignature(slotId: string) {
    if (!(await confirm({ title: "ลบรูปลายเซ็นของช่องนี้? (เอกสารที่ออกไปแล้วจะไม่เปลี่ยน)", destructive: true }))) return;
    setBusy(true);
    const r = await api(`${base}/signature?slot=${encodeURIComponent(slotId)}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return toast({ title: "ลบไม่สำเร็จ", description: r.message, variant: "destructive" });
    toast({ title: "ลบรูปลายเซ็นแล้ว", variant: "success" });
    router.refresh();
  }

  async function removeSignerSlot(idx: number) {
    const target = signers[idx];
    if (!target) return;
    if (!(await confirm({ title: `ลบช่องผู้ลงนามลำดับที่ ${idx + 1} ออกจากหลักสูตรนี้?`, destructive: true }))) return;
    const next = signers.filter((_, i) => i !== idx);
    await persistRoster(next);
  }

  function addSignerSlot() {
    if (signers.length >= MAX_COURSE_SIGNERS) return;
    const nextId = `signer-${Date.now().toString(36)}`;
    setSigners((prev) => [...prev, { id: nextId, name: "", title: null, signature_key: null }]);
    setDirty(true);
  }

  function moveSigner(idx: number, dir: -1 | 1) {
    const swap = idx + dir;
    if (swap < 0 || swap >= signers.length) return;
    const next = [...signers];
    [next[idx], next[swap]] = [next[swap]!, next[idx]!];
    setSigners(next);
    setDirty(true);
  }

  async function toggle(show: boolean) {
    if (dirty) {
      const ok = await persistRoster(signers, true);
      if (!ok) return;
    }
    setBusy(true);
    const r = await api(`${base}/signer`, { method: "PATCH", body: { show } });
    setBusy(false);
    if (!r.ok) return toast({ title: "เปลี่ยนไม่สำเร็จ", description: r.message, variant: "destructive" });
    toast({ title: show ? "เปิดการแสดงผู้ลงนามแล้ว" : "ปิดการแสดงผู้ลงนามแล้ว", description: "มีผลกับเอกสารที่ออกหลังจากนี้", variant: "success" });
    router.refresh();
  }

  const readyCount = signers.filter((s) => !!s.signature_key && !!s.name.trim()).length;
  const active = showSigner && readyCount > 0;

  return (
    <Card className="grid gap-4 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-foreground">
            <PenLine className="h-4 w-4" /> ลายเซ็นผู้ลงนามรายหลักสูตร (รองรับ 1–{MAX_COURSE_SIGNERS} ลายเซ็น · เฉพาะผู้ดูแลระบบ)
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            อัปโหลดลายเซ็นแยกตามหลักสูตรได้สูงสุด {MAX_COURSE_SIGNERS} คน (เช่น ผู้อำนวยการ + วิทยากร/ผู้รับผิดชอบหลักสูตร) ถ้าไม่มีลายเซ็นระบบจะรับรองด้วยลายมือชื่อดิจิทัล Ed25519 แทน
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={readyCount > 0 ? "success" : "secondary"}>พร้อมพิมพ์ {readyCount} ลายเซ็น</Badge>
          <div className="shrink-0 whitespace-nowrap">
            <Switch
              checked={active}
              disabled={busy || readyCount === 0}
              onCheckedChange={(v) => void toggle(v)}
              label={active ? "แสดงผู้ลงนาม" : "ไม่แสดงผู้ลงนาม"}
            />
          </div>
        </div>
      </div>

      {readyCount === 0 && (
        <Alert variant="default" title="ยังไม่มีผู้ลงนามที่พร้อมพิมพ์">
          กรอกชื่อผู้ลงนามและอัปโหลดไฟล์ลายเซ็นอย่างน้อย 1 ช่อง แล้วจึงเปิดสวิตช์แสดงผู้ลงนามด้านบน
        </Alert>
      )}

      <div className="grid gap-3">
        {signers.map((signer, idx) => (
          <div key={signer.id} className="grid gap-3 rounded-xl border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline">ผู้ลงนามคนที่ {idx + 1}</Badge>
                {signer.signature_key && signer.name.trim() ? (
                  <Badge variant="success">พร้อมพิมพ์</Badge>
                ) : (
                  <Badge variant="secondary">{signer.signature_key ? "รอชื่อผู้ลงนาม" : "รออัปโหลดลายเซ็น"}</Badge>
                )}
              </div>
              <div className="flex items-center gap-1">
                {signers.length > 1 && (
                  <>
                    <Button size="sm" variant="ghost" disabled={busy || idx === 0} onClick={() => moveSigner(idx, -1)} aria-label="เลื่อนขึ้น">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy || idx === signers.length - 1} onClick={() => moveSigner(idx, 1)} aria-label="เลื่อนลง">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void removeSignerSlot(idx)} aria-label="ลบผู้ลงนามคนนี้">
                      <UserMinus className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium">
                  ชื่อ-นามสกุลผู้ลงนาม
                  <Input
                    value={signer.name}
                    maxLength={255}
                    placeholder={idx === 0 ? "เช่น ว่าที่ร้อยตรี ดร.สมศักดิ์ วิชาการดี" : "เช่น อาจารย์ผู้รับผิดชอบหลักสูตร"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSigners((prev) => prev.map((s, i) => (i === idx ? { ...s, name: val } : s)));
                      setDirty(true);
                    }}
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  ตำแหน่ง
                  <Input
                    value={signer.title ?? ""}
                    maxLength={255}
                    placeholder={idx === 0 ? "เช่น ผู้อำนวยการวิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง" : "เช่น ผู้รับผิดชอบหลักสูตร / วิทยากร"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSigners((prev) => prev.map((s, i) => (i === idx ? { ...s, title: val || null } : s)));
                      setDirty(true);
                    }}
                  />
                </label>
              </div>

              <div className="grid gap-2">
                <div className="flex h-20 items-center justify-center rounded-lg border bg-white p-2">
                  {signer.signature_key ? (
                    // eslint-disable-next-line @next/next/no-img-element -- private, admin-only signature image
                    <img
                      src={`${base}/signature?slot=${encodeURIComponent(signer.id)}&v=${signer.signature_key.slice(0, 12)}`}
                      alt={`ลายเซ็นผู้ลงนามคนที่ ${idx + 1}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">ยังไม่มีรูปลายเซ็น</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" loading={busy} onClick={() => fileInputs.current[signer.id]?.click()} className="flex-1">
                    <Upload className="h-3.5 w-3.5" /> {signer.signature_key ? "เปลี่ยนรูป" : "อัปโหลดลายเซ็น"}
                  </Button>
                  {signer.signature_key && (
                    <Button size="sm" variant="outline" loading={busy} onClick={() => void removeSignature(signer.id)} aria-label="ลบรูปลายเซ็น">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <input
                  ref={(el) => {
                    fileInputs.current[signer.id] = el;
                  }}
                  type="file"
                  accept="image/png,image/jpeg"
                  hidden
                  onChange={(e) => e.target.files?.[0] && void upload(signer.id, e.target.files[0])}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {signers.length < MAX_COURSE_SIGNERS && (
            <Button size="sm" variant="outline" disabled={busy} onClick={addSignerSlot}>
              <Plus className="h-4 w-4" /> เพิ่มผู้ลงนาม ({signers.length}/{MAX_COURSE_SIGNERS})
            </Button>
          )}
          {dirty && (
            <Button size="sm" loading={busy} onClick={() => void persistRoster(signers)}>
              <Save className="h-4 w-4" /> บันทึกรายชื่อ/ลำดับผู้ลงนาม
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          ไฟล์ PNG พื้นหลังโปร่งใส (แนะนำ) หรือ JPG ไม่เกิน 1 MB ต่อไฟล์ · มีผลกับเอกสารที่ออกหลังจากนี้เท่านั้น
        </p>
      </div>
    </Card>
  );
}
