# บัญชีสมาชิก U01

เปิด /me แล้วเลือกหมวดหรือใช้ลิงก์ตรง เมนู Google จะแสดงเมื่อเปิดบริการ เจ้าของระบบไม่มีการตั้งค่าอีเมลเสริมหรือคำขอลบบัญชี

| จุดเข้า | ตรวจหลังโหลดใหม่ | ชุดทดสอบใน tests/e2e |
|---|---|---|
| #profile | ข้อมูลติดต่อคงอยู่และเลขประจำตัวถูกปิดบัง | profile |
| #emails และ #connections | แยกอีเมลที่ยืนยันแล้วและบัญชี Google | flow, google-signup-profile กรณี Google จริงต้องตรวจภายนอก |
| #password | เข้าด้วยรหัสใหม่และตรวจอายุลิงก์ | password-admin, recovery-cases |
| #devices | เห็นอุปกรณ์ที่ใช้อยู่และปฏิเสธการตัดอุปกรณ์ผู้อื่น | mobile-app, programs |
| #credential | ชื่อที่ยืนยันแล้วตรงกับเอกสาร | flow |
| #notifications | อ่านค่าที่บันทึกกลับจากเซิร์ฟเวอร์ | flow |
| #privacy | ดาวน์โหลด JSON และตรวจหัวไฟล์แนบ | flow |
| #tokens | รายการไม่แสดงค่าลับซ้ำและบันทึกการเพิกถอน | flow |

## ทะเบียนเส้นทาง

รายการอ้างอิงค้นจากข้อความเส้นทางในไฟล์ทดสอบ จึงต้องอ่านกรณีทดสอบแยกตามวิธีเรียก ชื่อไฟล์เพียงอย่างเดียวไม่ยืนยันว่าทดสอบครบทุกคำสั่ง เส้นทางที่ประกอบจากตัวแปรอาจไม่พบในรายการ

| เส้นทาง | วิธีเรียก | ไฟล์ที่อ้างถึง |
|---|---|---|
| `/api/auth/forgot-password` | POST | password-admin.e2e.ts, recovery-cases.e2e.ts, flow.e2e.ts |
| `/api/auth/google/callback` | GET | ตรวจเพิ่มเติม |
| `/api/auth/google/register` | POST | google-signup-profile.e2e.ts |
| `/api/auth/google` | GET | google-signup-profile.e2e.ts |
| `/api/auth/login/form` | POST | ตรวจเพิ่มเติม |
| `/api/auth/login` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/auth/logout` | POST | ตรวจเพิ่มเติม |
| `/api/auth/register` | POST | password-admin.e2e.ts, partner-api.e2e.ts, flow.e2e.ts, profile.e2e.ts |
| `/api/auth/resend-verification` | POST | ตรวจเพิ่มเติม |
| `/api/auth/reset-password` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/auth/verify-email` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/user/activity` | POST | ตรวจเพิ่มเติม |
| `/api/user/api-tokens` | POST, GET, DELETE | flow.e2e.ts |
| `/api/user/data-export` | GET | flow.e2e.ts |
| `/api/user/email-preferences` | GET, PATCH | flow.e2e.ts |
| `/api/user/emails/[id]/primary` | POST | ตรวจเพิ่มเติม |
| `/api/user/emails/[id]/resend` | POST | ตรวจเพิ่มเติม |
| `/api/user/emails/[id]` | DELETE | ตรวจเพิ่มเติม |
| `/api/user/emails` | GET, POST | flow.e2e.ts |
| `/api/user/lock-legal-name` | POST | units.e2e.ts, flow.e2e.ts, profile.e2e.ts |
| `/api/user/me` | GET, DELETE | application-files.e2e.ts, applications.e2e.ts, programs.e2e.ts, flow.e2e.ts |
| `/api/user/password/reset-link` | POST | password-admin.e2e.ts |
| `/api/user/password` | POST | password-admin.e2e.ts |
| `/api/user/profile` | GET, PUT, PATCH | google-signup-profile.e2e.ts, password-admin.e2e.ts, profile.e2e.ts |
| `/api/user/registrations` | GET | ตรวจเพิ่มเติม |
| `/api/user/sessions/[sessionId]` | DELETE | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/legal-name` | PATCH | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/reset-link` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/reset-password` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]` | GET, PATCH | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/sessions/[sessionId]` | DELETE | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/sessions/revoke` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/temporary-password` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/unlock-legal-name` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/unlock-login` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/[id]/verify-email` | POST | ตรวจเพิ่มเติม |
| `/api/admin/users/export` | GET | ตรวจเพิ่มเติม |
| `/api/admin/users` | PATCH, GET | password-admin.e2e.ts, programs.e2e.ts, flow.e2e.ts |
| `/api/admin/users/search` | GET | ตรวจเพิ่มเติม |
