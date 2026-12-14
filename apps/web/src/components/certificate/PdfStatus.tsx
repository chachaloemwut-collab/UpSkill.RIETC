"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function PdfStatus({ ready, failed }: { ready: boolean; failed: boolean }) {
  return <p className="text-sm" role="status">{ready ? "PDF พร้อมดาวน์โหลด" : failed ? "สร้าง PDF ไม่สำเร็จ กรุณาติดต่อผู้ดูแล" : "ออกวุฒิบัตรแล้ว กำลังสร้าง PDF"}</p>;
}

/** One bounded refresh loop per page, even when multiple files are pending. */
export function RefreshPendingPdf({ pending }: { pending: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!pending) return;
    let remaining = 24;
    const timer = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (--remaining === 0) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [pending, router]);
  return null;
}
