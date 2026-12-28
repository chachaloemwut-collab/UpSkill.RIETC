"use client";

import { Lock, Share2 } from "lucide-react";
import { Badge, useToast } from "@/components/ui";
import { CopyButton } from "@/components/buttons";

export function LessonVideoShareButton({
  videoId,
  isPublic = true,
}: {
  videoId: string;
  isPublic?: boolean;
}) {
  const toast = useToast();

  if (!isPublic) {
    return (
      <Badge
        variant="warning"
        className="gap-1.5 py-1 px-2.5 text-xs font-normal"
        title="วิดีโอนี้เป็นแบบไม่สาธารณะ ไม่อนุญาตให้คัดลอกลิงก์ภายนอก"
      >
        <Lock className="h-3.5 w-3.5" />
        วิดีโอไม่สาธารณะ (ไม่อนุญาตให้คัดลอก)
      </Badge>
    );
  }

  return (
    <CopyButton
      text={`https://www.youtube.com/watch?v=${videoId}`}
      size="sm"
      className="text-xs"
      title="คัดลอกลิงก์วิดีโอสาธารณะ"
      icon={<Share2 aria-hidden className="size-4" />}
      onCopied={() => toast({ brandState: "sharing", title: "คัดลอกลิงก์วิดีโอแล้ว", description: "คัดลอกลิงก์ YouTube ไปยังคลิปบอร์ดแล้ว", variant: "success" })}
      onFailed={() => toast({ title: "คัดลอกไม่สำเร็จ", variant: "destructive" })}
    >
      คัดลอกลิงก์วิดีโอ
    </CopyButton>
  );
}
