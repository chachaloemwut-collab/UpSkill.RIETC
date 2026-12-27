"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Alert, Button } from "@/components/ui";

/** AU15 setting. Off by default; only the system owner can switch it (other admins see the current value). */
export function EmailChangeApprovalForm({ requireSecondAdmin, canEdit }: { requireSecondAdmin: boolean; canEdit: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function toggle() {
    setBusy(true);
    setError(null);
    const r = await api("/api/admin/settings/email-change-approval", { method: "PATCH", body: { requireSecondAdmin: !requireSecondAdmin } });
    setBusy(false);
    if (!r.ok) setError(r.message);
    router.refresh();
  }
  return (
    <div className="grid gap-3 p-5" data-testid="email-change-approval">
      <p className="text-sm">
        {requireSecondAdmin
          ? "เปิดอยู่: การเปลี่ยนอีเมลสมาชิกโดยผู้ดูแลต้องมีผู้ดูแลคนที่สองอนุมัติก่อน ระบบจึงจะเปลี่ยนอีเมลและส่งลิงก์"
          : "ปิดอยู่ (ค่าเริ่มต้น): ผู้ดูแลคนเดียวเปลี่ยนอีเมลสมาชิกได้หลังตรวจตัวตน"}
      </p>
      {error && <Alert variant="destructive" title={error} />}
      {canEdit
        ? <Button variant="outline" loading={busy} onClick={() => void toggle()}>{requireSecondAdmin ? "ปิดการอนุมัติคนที่สอง" : "เปิดการอนุมัติคนที่สอง"}</Button>
        : <p className="text-xs text-muted-foreground">เฉพาะเจ้าของระบบเปลี่ยนค่านี้ได้</p>}
    </div>
  );
}
