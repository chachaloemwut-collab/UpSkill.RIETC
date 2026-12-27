"use client";
import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import { categories } from "@/lib/recovery";
import { requestHelp, trackHelp } from "./actions";

export function RecoveryForms({requestKey}:{requestKey:string}) {
  const [receipt, send, sending] = useActionState(requestHelp, { message: "" }, "/recovery");
  const [tracking, track, checking] = useActionState(trackHelp, { message: "" }, "/recovery");
  return <div className="grid gap-8">
    <section><h2 className="font-semibold">แจ้งงานทะเบียน</h2>
      {receipt.code ? <div role="status" className="grid gap-2 rounded border p-3">
        <p>{receipt.message}</p>
        <p>รหัสติดตาม <code className="text-lg font-semibold tracking-widest">{receipt.code}</code></p>
        <p className="text-sm">บอกรหัสนี้กับเจ้าหน้าที่เมื่อโทรหรือมาที่วิทยาลัย และใช้ช่องด้านล่างเพื่อดูสถานะ</p></div> :
        <form action={send} className="mt-3 grid gap-3">
          <input type="hidden" name="requestKey" value={requestKey}/>
          <label>ปัญหาที่พบ<select className="block w-full rounded border bg-background p-2" name="category" required>{Object.entries(categories).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>ชื่อและนามสกุลที่ใช้สมัครเรียน<Input name="fullName" required minLength={3} maxLength={200} autoComplete="name" /></label>
          <label>เลขประจำตัวประชาชน (ไม่บังคับ ช่วยให้เจ้าหน้าที่หาบัญชีเดิมได้เร็วขึ้น)<Input name="nationalId" inputMode="numeric" autoComplete="off" maxLength={17} /></label>
          <label>อีเมลหรือเบอร์โทรศัพท์ที่ติดต่อได้<Input name="contact" required maxLength={254} /></label>
          <p className="text-sm">ใช้ข้อมูลนี้เพื่อหาบัญชีเดิมและนัดตรวจสอบตัวตนเท่านั้น ระบบเก็บแบบเข้ารหัส กรุณาเก็บรหัสผ่านและรหัส OTP ไว้เป็นส่วนตัว เจ้าหน้าที่จะไม่ขอรหัสเหล่านี้</p>
          <Button type="submit" disabled={sending}>ส่งเรื่องให้ทะเบียน</Button><p role="status">{receipt.message}</p>
        </form>}
    </section>
    <section><h2 className="font-semibold">ติดตามเรื่องที่แจ้งไว้</h2>
      <form action={track} className="mt-3 grid gap-3">
        <label>รหัสติดตาม 8 ตัว (เช่น ACDE-3479)<Input name="code" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12} /></label>
        <details><summary className="cursor-pointer text-sm">แจ้งเรื่องไว้ก่อนมีรหัส 8 ตัว ใช้เลขเรื่องและรหัสติดตามเดิม</summary>
          <div className="mt-2 grid gap-3">
            <label>เลขเรื่อง<Input name="reference" maxLength={36} /></label>
            <label>รหัสติดตามเดิม<Input type="password" name="secret" autoComplete="off" maxLength={128} /></label>
          </div>
        </details>
        <Button type="submit" disabled={checking}>ตรวจสอบสถานะ</Button><p role="status">{tracking.message}</p>
      </form></section>
  </div>;
}
