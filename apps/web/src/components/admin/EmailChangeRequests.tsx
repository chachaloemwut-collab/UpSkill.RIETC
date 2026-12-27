"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Card } from "@/components/ui";

type Request = { id: string; userId: string; newEmail: string; proof: string; requestedBy: string; requester: string | null; target: string | null; createdAt: string; expiresAt: string };

const PROOF_LABEL: Record<string, string> = {
  in_person_id_card: "พบตัวพร้อมบัตรประชาชน",
  video_call_id_card: "วิดีโอคอลพร้อมบัตรประชาชน",
  callback_profile_phone: "โทรกลับเบอร์ในโปรไฟล์",
  callback_guardian_phone: "โทรกลับเบอร์ผู้ปกครองในโปรไฟล์",
};

/**
 * AU15: email changes waiting for a second admin. The requester can withdraw their own request; another admin can
 * approve it (the account changes and the link goes out only then) or turn it down.
 */
export function EmailChangeRequests({ requests, me }: { requests: Request[]; me: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!requests.length) return null;
  async function act(id: string, what: "approve" | "close") {
    setBusy(id + what);
    setError(null);
    const r = await api(`/api/admin/email-change-requests/${id}/${what}`, { body: {} });
    setBusy(null);
    if (!r.ok) setError(r.message);
    router.refresh();
  }
  return (
    <Card className="mb-4 grid gap-3 p-4" data-testid="email-change-requests">
      <h2 className="font-semibold">คำขอเปลี่ยนอีเมลที่รออนุมัติ ({requests.length})</h2>
      <p className="text-sm text-muted-foreground">ผู้อนุมัติต้องเป็นผู้ดูแลคนอื่น ตรวจว่าวิธีตรวจตัวตนที่บันทึกไว้เหมาะสมก่อนอนุมัติ</p>
      {error && <Alert variant="destructive" title={error} />}
      {requests.map((r) => (
        <div key={r.id} className="grid gap-2 rounded border p-3 text-sm">
          <p><Link className="underline" href={`/admin/users/${r.userId}`}>{r.target ?? "บัญชีสมาชิก"}</Link> → {r.newEmail}</p>
          <p>ขอโดย {r.requester ?? "ผู้ดูแล"} · {PROOF_LABEL[r.proof] ?? r.proof} · หมดอายุ {new Date(r.expiresAt).toLocaleString("th-TH")}</p>
          <div className="flex flex-wrap gap-2">
            {r.requestedBy !== me && <Button size="sm" loading={busy === r.id + "approve"} disabled={!!busy} onClick={() => void act(r.id, "approve")}>อนุมัติและส่งลิงก์</Button>}
            <Button size="sm" variant="outline" loading={busy === r.id + "close"} disabled={!!busy} onClick={() => void act(r.id, "close")}>{r.requestedBy === me ? "ถอนคำขอ" : "ไม่อนุมัติ"}</Button>
          </div>
        </div>
      ))}
    </Card>
  );
}
