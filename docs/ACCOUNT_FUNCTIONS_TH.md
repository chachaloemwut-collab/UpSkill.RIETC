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

ตรวจเส้นทางที่มีรหัสบัญชีและรหัสเซสชันจากคำขอที่ประกอบ URL ในชุดทดสอบด้วย ชื่อไฟล์ระบุหลักฐานบางกรณีของแต่ละเส้นทาง ขอบเขตของการทดสอบเพิ่มเติมมีดังนี้

- บัญชีจำลองเพิ่มอีเมลและยืนยันผ่าน Mailpit ก่อนตั้งเป็นอีเมลหลัก เข้าระบบใหม่ด้วยที่อยู่ใหม่ ตรวจการป้องกันลบอีเมลหลัก ลบที่อยู่เดิมแล้วอ่านรายการซ้ำ
- ผู้ดูแลยืนยันอีเมล แก้ไขและปลดล็อกชื่อ ตรวจค่าจากหน้ารายละเอียดผ่าน API ค้นหาและส่งออกข้อมูล ทดสอบการจำกัดสิทธิ์สมาชิกและเพิกถอนสองเซสชันพร้อมกัน
- ทดสอบฟอร์ม HTML กลับหน้าหลักสูตรของฉัน และออกจากระบบ ส่วน Google callback ทดสอบเฉพาะการยกเลิก ยังต้องทดสอบการอนุญาตจริง
- การขอส่งอีเมลซ้ำและกิจกรรมหน้าเว็บตรวจการตอบรับของ API เท่านั้น

| เส้นทาง | วิธีเรียก | ไฟล์ที่อ้างถึง |
|---|---|---|
| `/api/auth/forgot-password` | POST | password-admin.e2e.ts, recovery-cases.e2e.ts, flow.e2e.ts |
| `/api/auth/google/callback` | GET | account-acceptance.e2e.ts |
| `/api/auth/google/register` | POST | google-signup-profile.e2e.ts |
| `/api/auth/google` | GET | google-signup-profile.e2e.ts |
| `/api/auth/login/form` | POST | account-acceptance.e2e.ts |
| `/api/auth/login` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/auth/logout` | POST | account-acceptance.e2e.ts |
| `/api/auth/register` | POST | password-admin.e2e.ts, partner-api.e2e.ts, flow.e2e.ts, profile.e2e.ts |
| `/api/auth/resend-verification` | POST | account-acceptance.e2e.ts |
| `/api/auth/reset-password` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/auth/verify-email` | POST | password-admin.e2e.ts, flow.e2e.ts |
| `/api/user/activity` | POST | account-acceptance.e2e.ts |
| `/api/user/api-tokens` | POST, GET, DELETE | flow.e2e.ts |
| `/api/user/data-export` | GET | flow.e2e.ts |
| `/api/user/email-preferences` | GET, PATCH | flow.e2e.ts |
| `/api/user/emails/[id]/primary` | POST | account-acceptance.e2e.ts |
| `/api/user/emails/[id]/resend` | POST | account-acceptance.e2e.ts |
| `/api/user/emails/[id]` | DELETE | account-acceptance.e2e.ts |
| `/api/user/emails` | GET, POST | flow.e2e.ts, account-acceptance.e2e.ts |
| `/api/user/lock-legal-name` | POST | units.e2e.ts, flow.e2e.ts, profile.e2e.ts, account-acceptance.e2e.ts |
| `/api/user/me` | GET, DELETE | application-files.e2e.ts, applications.e2e.ts, programs.e2e.ts, flow.e2e.ts |
| `/api/user/password/reset-link` | POST | password-admin.e2e.ts |
| `/api/user/password` | POST | password-admin.e2e.ts |
| `/api/user/profile` | GET, PUT, PATCH | google-signup-profile.e2e.ts, password-admin.e2e.ts, profile.e2e.ts |
| `/api/user/registrations` | GET | account-acceptance.e2e.ts |
| `/api/user/sessions/[sessionId]` | DELETE | programs.e2e.ts |
| `/api/admin/users/[id]/legal-name` | PATCH | account-acceptance.e2e.ts |
| `/api/admin/users/[id]/reset-link` | POST | password-admin.e2e.ts |
| `/api/admin/users/[id]/reset-password` | POST | password-admin.e2e.ts |
| `/api/admin/users/[id]` | GET, PATCH | account-acceptance.e2e.ts |
| `/api/admin/users/[id]/sessions/[sessionId]` | DELETE | programs.e2e.ts |
| `/api/admin/users/[id]/sessions/revoke` | POST | account-acceptance.e2e.ts |
| `/api/admin/users/[id]/temporary-password` | POST | password-admin.e2e.ts |
| `/api/admin/users/[id]/unlock-legal-name` | POST | account-acceptance.e2e.ts |
| `/api/admin/users/[id]/unlock-login` | POST | password-admin.e2e.ts |
| `/api/admin/users/[id]/verify-email` | POST | account-acceptance.e2e.ts |
| `/api/admin/users/export` | GET | account-acceptance.e2e.ts |
| `/api/admin/users` | PATCH, GET | password-admin.e2e.ts, programs.e2e.ts, flow.e2e.ts |
| `/api/admin/users/search` | GET | account-acceptance.e2e.ts |
