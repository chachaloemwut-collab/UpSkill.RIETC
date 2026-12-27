import { Alert } from "@/components/ui";
import { emailHealth } from "@/server/admin/email-settings.service";

/**
 * AU14: warns admins while email sign-up is closed, either because outbound email is off/unconfigured or because
 * the latest test send failed. Server component: reads only availability and the test result, never credentials.
 */
export async function EmailHealthBanner() {
  const health = await emailHealth();
  if (health.signupAvailable) return null;
  const when = health.lastTestedAt ? ` (ทดสอบล่าสุด ${health.lastTestedAt.toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })})` : "";
  return (
    <div data-testid="email-health-banner" className="mb-4">
      <Alert variant="warning" title={health.available ? `การทดสอบส่งอีเมลล่าสุดไม่ผ่าน${when}` : "ระบบส่งอีเมลยังไม่พร้อมใช้งาน"}>
        ระบบปิดการสมัครด้วยอีเมลไว้ชั่วคราว และผู้ใช้จะเห็นช่องทางติดต่อเจ้าหน้าที่แทนลิงก์ทางอีเมล ตรวจค่าการส่งอีเมลที่แท็บ “อีเมลและ Google” แล้วกดทดสอบส่งอีกครั้ง
      </Alert>
    </div>
  );
}
