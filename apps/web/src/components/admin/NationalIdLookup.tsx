"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IdCard } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Input } from "@/components/ui";

/**
 * Find a member by national ID (POST: the number never goes into the URL). Opens the account page when found.
 * For helping someone who remembers neither the email nor the username, after checking who they are.
 */
export function NationalIdLookup() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("nationalId") as HTMLInputElement;
    setBusy(true);
    setMessage(null);
    const r = await api<{ userId: string | null }>("/api/admin/users/find-by-national-id", { body: { nationalId: input.value } });
    setBusy(false);
    if (!r.ok) return setMessage(r.message);
    if (!r.data.userId) return setMessage("ไม่พบบัญชีที่ใช้เลขประจำตัวประชาชนนี้");
    input.value = "";
    router.push(`/admin/users/${r.data.userId}`);
  }
  return (
    <form onSubmit={find} className="flex flex-wrap items-center gap-2">
      <Input aria-label="ค้นหาด้วยเลขประจำตัวประชาชน" name="nationalId" inputMode="numeric" autoComplete="off" maxLength={17} required placeholder="ค้นหาด้วยเลขประจำตัวประชาชน 13 หลัก" className="min-w-56 flex-1" />
      <Button type="submit" variant="outline" loading={busy}><IdCard className="h-4 w-4" /> เปิดบัญชี</Button>
      {message && <p role="status" className="w-full text-sm">{message}</p>}
    </form>
  );
}
