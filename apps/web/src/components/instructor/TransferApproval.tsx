"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, useToast } from "@/components/ui";
import { api } from "@/lib/api";

export function TransferApproval({ courseId, initial }: { courseId: string; initial: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return <Card className="mt-6 p-5">
    <h2 className="font-semibold">ข้อความเทียบโอนเฉพาะหลักสูตรนี้</h2>
    <p className="my-2 text-sm">ใช้กับวุฒิบัตรภาษาไทยที่ออกใหม่เท่านั้น ล้างข้อความเพื่อยกเลิกการใช้ครั้งถัดไป</p>
    <form className="grid gap-3" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const text = String(new FormData(form).get("text") ?? "").trim();
      setBusy(true);
      try {
        const result = await api(`/api/admin/courses/${courseId}/transfer`, { method: "PUT", body: { text, confirmed: true } });
        if (!result.ok) return toast({ variant: "destructive", title: "ยังบันทึกไม่ได้", description: result.message });
        toast({ variant: "success", title: "บันทึกข้อความสำหรับหลักสูตรนี้แล้ว" });
        const box = form.querySelector<HTMLInputElement>("input[type=checkbox]"); if (box) box.checked = false;
        router.refresh();
      } finally { setBusy(false); }
    }}>
      <Input aria-label="ข้อความที่อนุมัติ" name="text" maxLength={60} defaultValue={initial} />
      <label><input type="checkbox" required /> ยืนยันการอนุมัติหรือยกเลิกข้อความสำหรับหลักสูตรนี้</label>
      <Button type="submit" loading={busy}>บันทึกการอนุมัติ</Button>
    </form>
  </Card>;
}
