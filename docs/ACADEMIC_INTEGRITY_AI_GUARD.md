# มาตรฐานการป้องกันจริยธรรมการเรียนและการสอบ (Academic Integrity & Ethical AI Guard)

เอกสารนี้สรุปกลไก 2 ชั้นของระบบ UpskillReskill.RIETC เพื่อป้องกันการใช้ AI Agent หรือโปรแกรมอัตโนมัติเข้าเรียนนับชั่วโมงและทำแบบทดสอบแทนผู้ลงทะเบียน โดยคงความโปร่งใส ถูกต้องตามมาตรฐานเว็บ และไม่ใช้วิธีซ่อนคำสั่งหลอก (Prompt Injection)

## ชั้นที่ 1: สัญญาณทางจริยธรรมและมาตรฐานเว็บ (สำหรับ AI Agent ที่เคารพกติกา)

| กลไก | ไฟล์ | ผลการทำงาน |
|---|---|---|
| **Robots Policy (`robots.txt`)** | `apps/web/src/app/robots.ts` | อนุญาตหน้าสาธารณะ (`/`, `/courses`, `/verify`) และปิด `Disallow` หน้าเรียน หน้าข้อสอบ วุฒิบัตร บัญชี และ API สำหรับ `*` และ AI crawlers/agents |
| **HTTP Headers (`X-Robots-Tag`, `TDM-Reservation`)** | `apps/web/next.config.ts` | ส่ง `X-Robots-Tag: noindex, nofollow, noarchive, noai, noimageai`, `TDM-Reservation: 1` และ `Cache-Control: private, no-store` บนเส้นทาง `/courses/:slug/lessons/*`, `/quiz`, `/pre-test`, `/certificate` |
| **HTML Metadata มาตรฐาน** | `apps/web/src/lib/academic-integrity.ts` | เพิ่ม `<meta>` ระบุ `robots: noindex/nofollow/nocache`, `tdm-reservation: 1` และนโยบายการสอบวัดผลเพื่อออกวุฒิบัตรราชการ |
| **ป้ายประกาศจริยธรรมโปร่งใส (`AcademicIntegrityBanner`)** | `apps/web/src/components/study/AcademicIntegrityGuard.tsx` | แสดงข้อความภาษาไทยและอังกฤษชัดเจนบนหน้าเรียนและหน้าข้อสอบว่าเป็น Official Graded Certification Training & Assessment ห้ามใช้ AI/บอตทำแทน |
| **คำรับรองผู้เข้าสอบ (`HonorCodeGate`)** | `apps/web/src/components/course/QuizRunner.tsx` | บังคับผู้สอบติ๊กยืนยันด้วยตนเองก่อนปุ่ม "เริ่มทำแบบทดสอบ" จะกดได้ |

## ชั้นที่ 2: การป้องกันเชิงเทคนิค (สำหรับบอตหรือระบบอัตโนมัติที่ไม่เคารพกติกา)

- **นับเวลาเรียนฝั่งเซิร์ฟเวอร์ + กันกรอข้าม + กันเปิดหลายแท็บ**: ใน `LessonPlayer` และ `watch-time.service`
- **สุ่มข้อสอบจากคลัง + สุ่มตัวเลือก + จับเวลาฝั่งเซิร์ฟเวอร์**: ใน `quiz.service.ts`
- **บันทึกการสลับแท็บ/ย่อหน้าต่าง (`assessment_focus_events`)**: ใน `QuizRunner.tsx` และ `recordAssessmentFocus`
- **บันทึกความผิดปกติลง `audit_logs` (`quiz.integrity_anomaly`)**: ใน `submitAssessment` หากส่งข้อสอบเร็วเกินจริง (`< 1.5 วินาที/ข้อ` เมื่อมี ≥ 3 ข้อ) หรือสลับหน้าจอ `≥ 3` ครั้ง ระบบบันทึกหลักฐานถาวรเพื่อให้ผู้สอนตรวจสอบก่อนรับรองผล
- **โหมดทดลองสำหรับผู้สอน (`previewMode`)**: แยกออกจากเส้นทางผู้เรียนชัดเจน กรอวิดีโอ ความเร็ว `2×` และลองตอบคำถามได้อิสระ โดยไม่บันทึกเวลาเรียนและไม่ออกวุฒิบัตรจริง
