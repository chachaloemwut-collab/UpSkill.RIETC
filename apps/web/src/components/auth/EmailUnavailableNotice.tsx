import Link from "next/link";
import { buttonClass } from "@/components/ui";

/** The college's registration office (same number as the account recovery help on the forgot-password page) */
export const REGISTRAR_PHONE = { href: "tel:038685383", label: "038-685383" };

/**
 * AU11: shown instead of a bare "503" whenever the server answers EMAIL_UNAVAILABLE (outbound email is off or
 * not configured). It says what still works without email: staff on the phone, and the account recovery form.
 * `purpose` only changes the first sentence.
 */
export function EmailUnavailableNotice({ purpose = "link" }: { purpose?: "link" | "signup" | "code" }) {
  const lead = {
    link: "ขณะนี้ระบบส่งอีเมลขัดข้องชั่วคราว จึงยังส่งลิงก์ทางอีเมลไม่ได้",
    signup: "ขณะนี้ระบบส่งอีเมลขัดข้องชั่วคราว จึงปิดการสมัครด้วยอีเมลไว้ก่อน เพราะยังส่งลิงก์ยืนยันอีเมลไม่ได้",
    code: "ขณะนี้ระบบส่งอีเมลขัดข้องชั่วคราว จึงยังส่งรหัสยืนยันทางอีเมลไม่ได้",
  }[purpose];
  return (
    <section role="status" data-testid="email-unavailable" className="grid gap-3 rounded-lg border border-warning/40 bg-warning/5 p-4">
      <h2 className="font-semibold">ระบบอีเมลขัดข้องชั่วคราว</h2>
      <p className="text-sm">{lead} กรุณาลองใหม่ภายหลัง หรือติดต่อเจ้าหน้าที่งานทะเบียน</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/recovery" className={buttonClass("default", "md")}>แจ้งเรื่องให้เจ้าหน้าที่ช่วย</Link>
        <a href={REGISTRAR_PHONE.href} className={buttonClass("outline", "md")}>โทรหาวิทยาลัย {REGISTRAR_PHONE.label}</a>
      </div>
      <p className="text-xs text-muted-foreground">เจ้าหน้าที่จะตรวจตัวตนก่อนช่วยเหลือ และจะไม่ขอรหัสผ่านหรือรหัส OTP ของคุณ</p>
    </section>
  );
}
