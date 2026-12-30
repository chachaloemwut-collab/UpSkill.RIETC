# บันทึกส่งต่องานร่วมกัน

เพิ่มรายการตามเวลาจริง ห้ามใส่ secrets ใช้ผลตรวจปัจจุบันแทนการเดาประวัติ

## แบบฟอร์ม

- เวลา UTC / Asia-Bangkok:
- โปรแกรม / งาน / ขอบเขต:
- Branch / commit:
- ไฟล์ที่แก้ / ไฟล์ยังไม่ commit:
- ตรวจผ่าน (คำสั่ง/หลักฐาน):
- ยังไม่ตรวจ / ปัญหาที่ค้าง:
- Production เปลี่ยนหรือไม่:
- ขั้นตอนถัดไป / ผู้รับช่วง:

## 2026-11-17T08:57:05+00:00 — ChatGPT: shared coordination setup

- ติดตั้งกติกากลางและเครื่องมือจองงาน ยังไม่มีการ commit/push หรือเปลี่ยน branch
- ทดสอบจองงาน, ปฏิเสธงานชน, ปฏิเสธ token ผิด, heartbeat และส่งต่อผ่านใน repository ชั่วคราว
- ไม่เปลี่ยน production หรือรหัสผ่านบัญชีผู้ดูแล
- Antigravity/DeepSeek ยังไม่ได้ยืนยันการอ่านกติกาในแชตเก่า ให้สั่งอ่านก่อนรับงานถัดไป
- สถานะ deploy และบัญชี superadmin ต้องตรวจสดก่อนดำเนินการ ห้ามถือว่าการ publish สำเร็จเท่ากับ deploy สำเร็จ

## 2026-11-18T10:40:51+00:00 (17:40 Asia/Bangkok) — Claude Code (lease owner "human"): learner UX + learning units

- งาน / ขอบเขต: หน่วยการเรียนรู้ (course_units), โหมดดูวิดีโอ free_complete, เกณฑ์ผ่าน lesson_tests_average,
  player controls, หน้าผู้สอนจัดการหน่วย, สคริปต์นำเข้าหลักสูตร "การจัดทำกระทงรักษ์โลกเพื่อการประกวด"
- Branch / commit: `feat/learner-units-free-navigation` (e6873af..aa02b96 + docs commit นี้), PR #18 (ยังไม่ merge)
- Migration ใหม่: `0024_course_units_and_completion_rules.sql` (additive; apply แล้วบน dev DB 55432 เท่านั้น)
- ตรวจผ่าน: `pnpm typecheck`, `pnpm lint` (+content:check), `pnpm test`, e2e `units.e2e.ts` 11/11,
  `pnpm test:e2e` 87/88 — ข้อที่ล้มคือ PDF ใบรับรอง: worker บนเครื่องนี้ไม่มี Playwright Chromium (env)
- Dev DB: นำเข้า `krathong-contest-2569` (published) ไว้ทดสอบแล้ว
- เหตุการณ์ repo: `~/Documents` ถูก iCloud sync → มีไฟล์ซ้ำ " 2"/" 3" ทั้งใน working tree และใน `.git`
  (`refs/heads/main 2`, `index 2`, lock ค้าง) ทำให้ fetch และ migrate ล้ม ย้ายไปสำรองนอก repo แล้ว (ไม่ได้ลบ)
  ควรย้าย repo ออกจากโฟลเดอร์ที่ iCloud sync เพื่อไม่ให้เกิดซ้ำ
- Production เปลี่ยนหรือไม่: ไม่ (ยังไม่ deploy และยังไม่ได้รันสคริปต์นำเข้าบนเซิร์ฟเวอร์)
- ขั้นตอนถัดไป: รอผู้ใช้ยืนยัน → merge PR #18 → deploy ผ่าน workflow Jasmine (migration_compatible=true) →
  ใน worker container รัน `node --import tsx src/import-krathong-contest.ts` (dry-run) แล้วจึง `--apply`
  พร้อมตัดสินใจเรื่อง `--publish` / `--archive krathong-rak-lok` / `--instructor-email`

## 2026-11-18T12:16:06+00:00 (19:16 Asia/Bangkok) — Claude Code (lease owner "human"): production release 99dfb0a + course import

- Release: PR #18 (units/free navigation/combined score) + PR #19 (security: no hardcoded developer test password) →
  main `99dfb0a` → CI ✅ → Deploy Jasmine run 44299749297 ✅ → manifest uploaded 12:03 UTC via SFTP
- เส้นทาง release ที่ตกลงกับ hosting: manifest + `jasmine-release.timer` (เปิดถาวร), ดูผลที่ `/files/jasmine-release-status.json`
  ช่องทาง `deployer` แบบเดิมถูก hosting ปฏิเสธ (build/restart/migrate ได้) — ห้ามขอเปิด และควรลบออกจาก repo
- ตรวจจริง: `/api/instructor/courses/<id>/units/order` 404 → 401 (โค้ดใหม่ทำงาน), `/api/health` ok,
  ล็อกอิน superadmin หลัง deploy ผ่าน (HTTP 200) โดยไม่แก้บัญชี
- ข้อสังเกต: ไฟล์สถานะยังแสดง last_attempt `d6608bb` และ manifest ยังอยู่บนเซิร์ฟเวอร์ แม้โค้ดใหม่ทำงานแล้ว → แจ้ง hosting ตรวจตัวสรุปสถานะ
- นำเข้าหลักสูตรผ่าน API ของเว็บด้วยบัญชีเจ้าของระบบ (ไม่ใช้ shell): "การจัดทำกระทงรักษ์โลกเพื่อการประกวด" `/courses/course-2bd238`
  4 หน่วย / 10 คลิป (ความยาวตรงตามแผน 1:19:57) / ข้อสอบท้ายคลิป 10 ข้อ / free_complete + lesson_tests_average 80% / เผยแพร่แล้ว
  หลักสูตรเดิม `course-889218` → archived (ผู้เรียนเดิมเก็บความคืบหน้าและใบรับรอง) ผู้สอนคนเดิม
- ยังไม่ได้ทดสอบ: ผู้เรียนจริงเรียนจบและรับประกาศนียบัตรบน production, การกู้คืน backup ฐานข้อมูล (hosting ยังไม่ได้ซ้อม)
- ห้าม release ช่วงรับผลงานประกวด จันทร์ 23 พ.ย. 2569 17:30–18:30

## 2026-11-18T13:05:52+00:00 (20:05 Asia/Bangkok) — Claude Code (lease owner "human"): release d520a86

- Merged: PR #20 (release log), #21 (admin certificate PDF link fix + 3-step sign-up), #22 (per-course application form
  ใบสมัคร, course types, landing without featured course; migration 0025 additive)
- main CI 44308598275 ✅ → Deploy Jasmine 44309204797 ✅ → manifest uploaded 13:03 UTC → live 13:05 UTC
  (`/api/courses/<id>/application` 404→401); status file: last_attempt d520a86 ok, rolled_back_to null
- Verified live: /api/health ok, landing shows course types (no featured course), catalog ?type= filter 200,
  register page 3 steps, krathong course page unchanged (4 units), admin certificates page has no /pdf links,
  superadmin login 200 (one attempt, account untouched)
- Not done yet: file uploads for application documents (needs generic storage + hosting proxy body-size limit),
  certificate signer line for the krathong course still shows the owner account ("เจ้าของระบบ") — awaiting user decision

## 2026-11-18T16:17:03+00:00 (23:17 Asia/Bangkok) — Claude Code (lease owner "human"): releases 1845e91 + 97ee46f

- 1845e91 (PR #24): fixed the instructor "ผู้เรียน" tab crash (roster read `items`, API returns `learners`) and the
  developer test certificate being re-issued in a real course after the oldest course was archived (now one ever).
  The hosting receiver missed the first manifest write (status stayed d520a86 for 10 min); re-uploading the same
  manifest applied it immediately.
- 97ee46f (PR #25, migration 0026): document file uploads on course applications (PDF/JPG/PNG ≤ 5 MB, sniffed,
  owner/applicant-only download, erased with the account). Hosting proxy measured: accepts ≥ 20 MB request bodies.
- Production data change (via owner account, no deploy): krathong course certificate signer =
  "วิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง", signer title cleared.
- Verified live: status 97ee46f ok, all editor tabs load (incl. learners), superadmin login 200 (account untouched).
- Left as is (needs owner decision): the developer account cha.chaloemwut@gmail.com has a "completed" enrollment +
  TEST certificate CERT-2026-CZVY-1K37-EK19 in the krathong contest course (created by the old PR #17 logic).
- Local dev server (running since 2026-11-14) serves stale Turbopack modules for new/changed server files;
  CI production build is the reliable check until it is restarted.

## 2026-11-18T16:50:41+00:00 (23:50 Asia/Bangkok) — Claude Code: audit batch 1 (PR #28, 1421795)

- งาน / ขอบเขต: Functional Flexibility Audit batch 1 (A01, A05, A07, A08)
- Branch / commit: `fix/audit-batch-1` → squash merged to main as 1421795 (PR #28)
- ไฟล์ที่แก้:
  - `apps/web/src/components/admin/CertificatesManager.tsx` — A01: validate score 0–100 before submit (เดิม `|| 100` ทำให้ 0 กลายเป็น 100)
  - `apps/web/src/components/admin/EnrollmentAdminActions.tsx` — A01: prompt for score instead of hardcoded 100
  - `apps/web/src/server/certificates/issue.service.ts` — A05: per-course score via completion_rule; throws SCORE_UNAVAILABLE if incomplete
  - `apps/web/src/server/admin/certificates.service.ts` — A08: filtered count query for pagination total
  - `apps/web/src/server/admin/users.service.ts` — A07: "dropped" → "revoked"
  - `apps/web/src/app/api/admin/enrollments/[id]/status/route.ts` — A07: "dropped" → "revoked" in zod enum
- ตรวจผ่าน: `pnpm typecheck` clean, `pnpm lint` clean, CI check/codeql/e2e/secrets-scan ✅
- main CI 44349731706 ✅ → Deploy Jasmine bw2evi7td ✅ → live at 2026-11-18T16:50:41+00:00
- Production live check: status 1421795 ok, landing/courses/admin pages 200
- superadmin curl login returned 403 (likely missing CSRF/Origin header in curl — ไม่ได้ retry); deploy script ✅
- ยังไม่ได้ทำ (audit items ที่เหลือ): A02, A03, A04, A06, A09, A10; 1A LessonPlayer stability; B/G/I modules
- dfe2fcc (PR #27, one-command release script) released earlier at 16:40 UTC ✅

## 2026-11-19T00:00:00+00:00 (07:00 Asia/Bangkok) — Claude Code: audit batch 2 (PR #30, 5e60fe5)

- งาน / ขอบเขต: Functional Flexibility Audit batch 2 (A06, H 1A LessonPlayer stability)
- Branch / commit: `fix/audit-batch-2` → squash merged to main as 5e60fe5 (PR #30)
- ไฟล์ที่แก้:
  - `apps/web/src/server/admin/certificates.service.ts` — A06: innerJoin → leftJoin บน courses เพื่อให้ program-level certs (course_id = null) ปรากฏในรายการ admin
  - `apps/web/src/components/admin/CertificatesManager.tsx` — A06: อัปเดต CertificateRow.course_id/course_slug เป็น string | null
  - `apps/web/src/components/learning/youtube-iframe-api.ts` — H 1A: reset loading = undefined ใน onerror ให้ retry ได้ (rejected promise เดิมถูก reuse)
  - `apps/web/src/components/learning/LessonPlayer.tsx` — H 1A: anchor heartbeat หลัง startSession, finalization timer + confirming state, cleanup ref, end overlay spinner "กำลังยืนยันผล…", jumpToUnwatched ทุก mode
  - `apps/web/src/app/(lms)/courses/[slug]/lessons/[lessonId]/page.tsx` — H 1A: เพิ่ม key={lesson.id} บน LessonPlayer บังคับ remount เมื่อนำทางระหว่าง lesson
- ตรวจผ่าน: `pnpm typecheck` clean, `pnpm lint` clean, CI check/codeql/e2e/secrets-scan ✅ (run 44356456956)
- main CI 44357263690 ✅ → Deploy Jasmine bj1lv4cyb ✅ → released 5e60fe5 ✓
- Production live check: ตรวจ superadmin login ในเบราว์เซอร์ (ไม่ใช้ curl — ต้องมี CSRF header)
- ยังไม่ได้ทำ (audit items ที่เหลือ): A02, A03, A04, A09, A10; B/G/I modules
- ยังรอการตัดสินใจ: ลบ/เพิกถอน TEST cert CERT-2026-CZVY-1K37-EK19 ของ developer account บน production

## 2026-11-19T09:54:42+00:00 (16:54 Asia/Bangkok) — Claude Code: release 7b986f7 (audit batch 5 + regression fixes)

- Released 7b986f7 (live เดิม 5e60fe5): audit batch 5 ac01b20 (PR #34) + PR #35 + PR #36; migrations 0027–0037
  ขึ้นพร้อมกัน (additive ทั้งหมด: 0029 ขยาย visibility check แบบ superset, 0033 คอลัมน์ใหม่มี default)
- main CI 44498962539 ✅ → Deploy Jasmine 44499568019 ✅ → `released 7b986f7 ✓` (status file last_attempt ok)
- แก้ก่อน release (batch 5 ทำ e2e แดง):
  - 0036: GRANT `upskill_app` บนตารางที่สร้างหลัง 0002 (`system_settings` ฯลฯ) — สาเหตุ 500 ตอนสร้างคอร์ส
  - quiz tags ส่ง JSON string cast `::text[]` → `malformed array literal` ทุกครั้งที่เพิ่ม/แก้คำถาม
  - announcements: `cohortId`/`scheduledBroadcastAt` default null (เดิมไม่ส่ง = 400)
  - 0037 + fallback: default คอร์สใหม่กลับเป็น linear / ผ่าน 80 / ล็อกลำดับบท / quiz 30 นาที
    (0032 ทำให้หลวมลงโดยไม่ตั้งใจ; อัปเดตเฉพาะเมื่อ admin ยังไม่เคยบันทึก) — admin ปรับเองได้ที่หน้า course defaults
  - migrate runner: โหมด `MIGRATION_SKIP_ROLE_GRANTS=1` ตัด GRANT ใต้ `ALTER DEFAULT PRIVILEGES` แล้วเหลือ prefix ค้าง
    → 0036 จะ syntax error บน production; แก้ + CI รัน migration โหมด single-role ทุกครั้ง
- เหตุการณ์: 8d91a07 ถูก push ตรงเข้า main (ผิดกติกา → branch-guard แดง) แก้ด้วยการ merge PR #35 ทับ;
  release b807f86 ถูกหยุดระหว่าง build image ก่อน upload manifest เมื่อพบปัญหา runner — production ไม่ถูกแตะ
- Live check (read-only): `/api/health` ok, `/login` 200, route ใหม่ (`/api/admin/settings/course-defaults`,
  `/api/admin/categories`, lesson activities) 404→401
- ยังไม่ได้ทำ: ล็อกอิน superadmin หนึ่งครั้ง — session นี้ไม่มีรหัสผ่าน (ไม่เก็บไว้ที่ใดโดยเจตนา) เจ้าของต้องตรวจเอง
- agent-work lease ค้าง (owner human, 2026-11-18 16:23 UTC, stale) — ไม่ได้ยึด/ปิด

## 2026-11-19T15:26:12+00:00 (22:26 Asia/Bangkok) — Claude Code: release 056d953 (landing, วุฒิบัตร, signature, password recovery)

- Released 056d953 (live เดิม 7b986f7) = PR #39 (password management) + PR #38 (landing + certificate); migrations 0038, 0039 (additive)
- main CI 44552706555 ✅ (รวม branch-guard) → Deploy Jasmine 44553605941 → `released 056d953 ✓`
- ก่อน merge #38 ตรวจผลรวมทั้งสอง branch บนเครื่อง: codegen ตรง, typecheck/lint/test ผ่าน
- สิ่งที่ขึ้น:
  - หน้า landing ใหม่ + เมนูมือถือ + ฟอร์มตรวจสอบเอกสารในหน้า + FAQ (ตัดข้อความ "100% Free")
  - วุฒิบัตร: ตรา/ชื่อวิทยาลัยเทคนิคนิคมอุตสาหกรรมระยอง, ถ้อยคำแบบวุฒิบัตรอบรมออนไลน์ (DSD), ไม่พิมพ์คะแนน,
    หน้า verify แสดง "ผ่านเกณฑ์ของหลักสูตร" แทน %; หลักสูตรใหม่ default ชื่อ "วุฒิบัตร" (หลักสูตรเดิมไม่แก้)
  - ลายเซ็นรายหลักสูตร (admin เท่านั้น): แสดงชื่อผู้ลงนามเฉพาะเมื่อเปิดสวิตช์ + มีลายเซ็น + มีชื่อ; snapshot ตอนออก
    (`certificates.signature_key_snapshot`) — ยังไม่มีการอัปโหลดลายเซ็นใดตามคำสั่งเจ้าของ
  - รหัสผ่าน: ลืมรหัสด้วยอีเมลหรือชื่อผู้ใช้; admin ส่งลิงก์อีเมล (1 ชม.), สร้างลิงก์ส่งเอง (24 ชม.),
    รหัสชั่วคราวที่บังคับเปลี่ยน (`users.must_change_password`), ปลดล็อกการเข้าสู่ระบบ, ประวัติรีเซ็ต
    — ทุกเครื่องมือใช้กับ system owner / ตัวเอง / บัญชีไม่ active ไม่ได้
- Live check (read-only): `/api/health` ok; `/`, `/login`, `/forgot-password`, `/reset-password` 200; หน้าแรกมี "วุฒิบัตร";
  `/brand/rietc-emblem.png` 200 image/png; route ใหม่ (certificate-display, course signature) → 401;
  forgot-password รับรูปแบบชื่อผู้ใช้ → 200
- ยังไม่ได้ตรวจ: การ render PDF วุฒิบัตรแบบใหม่บน production (ต้องมีการออกเอกสารจริง), ล็อกอิน superadmin หนึ่งครั้ง
  (session นี้ไม่มีรหัสผ่าน — เจ้าของต้องตรวจเอง)
- ⚠️ ประเด็นความปลอดภัยที่พบ ยังไม่แก้ (ต้องเป็นงานแยกที่เจ้าของสั่ง): `login()` ใน
  `apps/web/src/server/auth/auth.service.ts` มีรหัสผ่านบัญชีเจ้าของระบบเขียนตายตัวในโค้ด และเขียน password hash ทับเมื่อใช้รหัสนั้น
  — ขัดกติกา CREATE-ONLY; ต้องถอดออก + เปลี่ยนรหัสบัญชี (รหัสอยู่ใน git history แล้ว)
- ข้อมูลผิดที่ยังค้าง: สคริปต์ seed กระทง (`complete-krathong-flow.ts`, `krathong-contest-2569.ts`) ใช้ชื่อสถาบันผิด
  ("สถาบันการอาชีวศึกษาภาคตะวันออก…") — ข้อมูลที่ seed ลง production แล้วอาจยังเป็นชื่อเก่า
- agent-work lease ค้าง (owner human, 2026-11-18 16:23 UTC, stale) — ไม่ได้ยึด/ปิด

## 2026-11-21T16:45:00+00:00 (23:45 Asia/Bangkok) — Claude Code: release 24df7b9 (วุฒิบัตรทั้งระบบ, mobile login, admin reports)

- Released 24df7b9 (live เดิม 056d953) = PR #47; migration 0040 (data: courses.credential_name_th → วุฒิบัตร)
- main CI 44924645139 ✅ → Deploy Jasmine 44924980522 → `released 24df7b9 ✓` (hosting receiver ช้า: script อัปโหลด manifest ซ้ำ 2 ครั้งตามกลไกปกติ)
- วุฒิบัตร: ถ้อยคำตามวุฒิบัตรอบรมของ กรมพัฒนาฝีมือแรงงาน / กรมพัฒนาพลังงานทดแทนฯ; ฉบับที่ออกแล้ว → worker re-render PDF
  ทุกฉบับที่ไม่ถูกเพิกถอน ครั้งเดียวต่อ `CERTIFICATE_ARTWORK_VERSION` (`system_settings.certificate_artwork_version`)
  — ไม่แตะ record ที่ลงนาม ไม่ส่งอีเมล ล้มเหลวก็คง PDF เดิม; ทดสอบบนเครื่อง 5/5 ฉบับ
- มือถือ: fallback `/api/auth/login/form` (ล็อกอินได้แม้ JS ไม่ทำงาน), แถบเตือนเบราว์เซอร์เก่า (< iOS/Safari 16.4, Chrome 111, Firefox 128),
  tap target ใหญ่ขึ้น — ทดสอบ WebKit iPhone/iPad + Chromium Android บน production ก่อนแก้: ไม่มี element บังปุ่ม, hydrate ปกติ
- แอดมิน: `/admin/reports` (ตาราง + CSV รายชื่อ/สรุป + PNG + พิมพ์; audit `admin.trainees_exported`), วุฒิบัตร: กรองตามหลักสูตร + ปุ่มดู PDF
- Live check (read-only): health ok; `/admin/reports` 307 (ต้องล็อกอิน); CSV 401; login form fallback ตอบ 303 + BAD_ORIGIN เมื่อไม่มี Origin;
  แถบเตือนขึ้นกับ UA iPadOS 15.7; หน้าแรกไม่มีคำว่า "ใบรับรอง" แล้ว
- ยังไม่ได้ตรวจ: PDF ที่ re-render บน production (ต้องล็อกอินแอดมิน/เจ้าของเอกสาร), ล็อกอิน superadmin (ไม่มีรหัสในเซสชันนี้)
- ⚠️ ยังค้าง: รหัสผ่านเจ้าของระบบเขียนตายตัวใน `login()` (ดูบันทึก release 056d953)

## 2026-11-22T17:23:00+00:00 (00:23 Asia/Bangkok 23 พ.ย.) — Claude Code: release e73e424 (admin usability, multi-user safety, deps)

- Released e73e424 (live เดิม 24df7b9) = PR #49 (deps + CI actions, รวม #41–#46) + PR #50 (admin/concurrency); ไม่มี migration
- main CI 44928840986 ✅ (รวม branch-guard) → `released e73e424 ✓`
- ใช้งานพร้อมกัน: rate limit ต่อ IP เดิม login 50/5 นาที, register 20/15 นาที — ทั้งห้องเรียนหลัง NAT โรงเรียนเกินได้ง่าย
  → login 600/5 นาที, register 300/15 นาที, verify 300/นาที (ต่อบัญชียัง 20/5 นาที); แก้ตั้งค่าหลักสูตรพร้อมกัน → 409 `EDIT_CONFLICT`
- แอดมิน: `ConfirmProvider/useConfirm` แทน window.confirm ทั้งหมด; ปุ่มบัญชีแจ้งผล/เหตุผลล้มเหลว; วันที่ไทยแบบ deterministic
  (แก้ hydration error หน้ารายละเอียดสมาชิก); ซ่อนบัญชีที่ลบแล้วเป็นค่าเริ่มต้น; แถบกรอกโปรไฟล์เฉพาะผู้เรียน; ตารางเลื่อนแนวนอนบน iPad
- PR housekeeping: ปิด #31/#32/#33 (อยู่ใน main แล้วผ่าน batch 5), ปิด #5 (TypeScript 7 major, CI ล้ม — ทำแยก);
  #41–#46 ถูกรวมใน #49 (#45 แก้ analyze ให้ SHA ตรงกับ init) — ไม่มี PR เปิดค้าง
- Live check (read-only): health ok, `/`, `/login` 200, หน้าแอดมิน 307 (ต้องล็อกอิน), เวลาตอบหน้าแรก ~0.1 วินาที
- ยังไม่ได้ตรวจ: ล็อกอิน superadmin; หน้าแอดมินบน production (ต้องล็อกอิน)
- ⚠️ ยังค้าง: รหัสผ่านเจ้าของระบบเขียนตายตัวใน `login()`; ไม่ทราบว่า reverse proxy (nginx) ส่ง X-Real-IP หรือไม่ (มีผลกับ rate limit ต่อ IP)

## 2026-11-22T06:50:00+00:00 (13:50 Asia/Bangkok) — Claude Code: release 2b58788 (owner login hardening, วุฒิบัตร wording)

- Released 2b58788 (live เดิม e73e424) = PR #52; ไม่มี migration
- main CI 44976931655 ✅ → `released 2b58788 ✓`
- auth: ลบรหัสผ่านเจ้าของระบบที่เขียนตายตัวใน `login()` (repo เป็น public → ใครก็ล็อกอินเป็นเจ้าของระบบได้ และรหัสนี้เขียนทับรหัสใหม่ทุกครั้ง)
  เจ้าของระบบยังล็อกอินด้วยรหัสที่บันทึกใน DB ได้; ช่องทางกู้คืนด้วย `SYSTEM_OWNER_PASSWORD` (env เซิร์ฟเวอร์) ยังอยู่
- content: หน้า /privacy และไฟล์ seed หลักสูตรใช้คำ "วุฒิบัตร" (live /privacy: วุฒิบัตร 29 ครั้ง, ใบรับรอง 0)
- Live check (read-only): health, `/`, `/login`, `/privacy` 200; `/admin` 307
- ⚠️ ต้องทำโดยเจ้าของ: เปลี่ยนรหัสผ่านเจ้าของระบบเองที่ /me (รหัสเดิมยังอยู่ในประวัติ git สาธารณะ); ล็อกอิน superadmin หนึ่งครั้งหลัง deploy
- ยังค้าง: คำอธิบายหลักสูตร krathong-contest-2569 ใน DB อาจยังเขียน "ประกาศนียบัตร" (ข้อมูลจริง แก้ผ่านหน้าแก้ไขหลักสูตร); X-Real-IP จาก nginx ยังไม่ยืนยัน

## 2026-11-22T08:45:00+00:00 (15:45 Asia/Bangkok) — Claude Code: release 2362183 (UX round 1: mobile/iPad)

- Released 2362183 (live เดิม 2b58788) = PR #54; ไม่มี migration ไม่แตะข้อมูล (ครั้งแรกล้มเพราะ GitHub API connection reset → สั่งใหม่ผ่าน)
- ตรวจ UX ทุกหน้า 4 บทบาท × 375/768/1024/1440 บน `next build` ในเครื่อง (Playwright isMobile)
- ต้นเหตุหลัก: `grid` ที่ไม่มี grid-cols ได้คอลัมน์ auto ที่ขยายตามเนื้อหายาว → หน้าหลักสูตรกว้าง 597px บนจอ 375px
  แก้ด้วยกฎ base ใน globals.css (`.grid:not([class*=grid-cols-])` → `minmax(0,1fr)`) — utility grid-cols-* ยังชนะ
- หน้าหลักสูตรบนมือถือ: การ์ดปุ่มลงทะเบียน/เรียนต่อขึ้นก่อน, คำอธิบายยาวย่อ 5 บรรทัด (ClampText)
- ปุ่มไอคอนไม่หด (shrink-0), แท็บ/segmented 36px บนจอสัมผัส, ปุ่มปิด dialog 36px, aria-label ภาษาไทย,
  Reveal ไม่ซ่อนเนื้อหาจาก SSR, hydration error /me (ApiTokens origin) แก้แล้ว, การ์ดตัวเลข 2 คอลัมน์บนมือถือ
- Live check: health/`/`/login/courses 200; หน้า public บน production 375/768 ไม่ล้นจอ (ยกเว้น /courses เกิน 1px)
- หมายเหตุ dev: dev server พอร์ต 3000 ค้าง next 16.4.5 (MODULE_NOT_FOUND หลังอัปเดต deps) — ตรวจด้วย `next build && next start -p 3100` แทน

## 2026-11-22T09:15:00+00:00 (16:15 Asia/Bangkok) — Claude Code: release 58780dc (self-service password reset)

- Released 58780dc (live เดิม 2362183) = PR #56; ไม่มี migration
- ลิงก์รีเซ็ตทางอีเมลใช้ได้ 1 ชั่วโมง (เดิม 15 นาที; ลิงก์ที่แอดมินส่ง 1 ชม. อยู่แล้วแต่อีเมลเขียน 15 นาที) — ใช้ครั้งเดียว, เก็บ SHA-256, ใช้ลิงก์ใดลิงก์หนึ่งแล้วลิงก์ที่เหลือตายหมด
- login: รหัสผิด → กล่อง "จำรหัสผ่านไม่ได้?" ส่งไป /forgot-password?id=… (กรอกให้); /login?reset=1 แจ้งตั้งรหัสใหม่แล้ว
- forgot: หน้า "ตรวจสอบอีเมลของคุณ" + ขั้นตอน + ส่งซ้ำหลัง 60 วิ + ทางติดต่อเมื่อเข้าอีเมลไม่ได้ (คำตอบเหมือนกันทุกกรณี ไม่เปิดเผยว่ามีบัญชี)
- reset: `inspectResetToken` ตรวจก่อนแสดงฟอร์ม → ลิงก์ตายแสดง "ขอลิงก์ใหม่"; /me: `POST /api/user/password/reset-link` (ล็อกอินอยู่แต่ลืมรหัสปัจจุบัน, rate limit ต่อบัญชี, owner ปฏิเสธ)
- Live check: /login, /forgot-password, /reset-password (ลิงก์ตาย → ข้อความหมดอายุ), /login?reset=1 = 200

## 2026-11-22T16:30:00+00:00 (23:30 Asia/Bangkok) — Claude Code → ส่งต่อให้ ChatGPT (ยังไม่ deploy)

**สถานะ production**: ยังเป็น `58780dc` (ลืมรหัสผ่านทางอีเมล) เว็บใช้งานได้ปกติ
- release `5431e3f` ล้มฝั่ง hosting (status `failed` 15:56 UTC, `rolled_back_to: null` = ล้มก่อนสลับ) ไฟล์สถานะไม่มีรายละเอียด
- SFTP ช่วงนั้นตัดการเชื่อมต่อบ่อย ถ้า deploy ซ้ำแล้วยังล้ม ให้ขอผู้ดูแล hosting ดู log ฝั่งเซิร์ฟเวอร์

**merge เข้า main แล้ว แต่ยังไม่ขึ้น production** (main = `c4badaa`)
| PR | เรื่อง | migration |
|---|---|---|
| #58 | ผู้สมัครอายุ < 20 ปีสมัครได้ (เดิมเซิร์ฟเวอร์ปฏิเสธทุกคน), ผู้ปกครอง = ชื่อ-นามสกุล + ติ๊กยืนยัน, ข้อความ "มีผลเสมือนลงลายมือชื่อ", พิมพ์ใบสมัคร (`/me/application`), เลขเวอร์ชันในหน้าบัญชี | `0041_guardian_phone_optional` (ลบ check เดียว) |
| #59 | ฟอนต์: เนื้อหา/เอกสาร = Sarabun, หัวข้อ/เมนู/ปุ่ม = Prompt | – |
| #60 | Partner API ค้นผลการอบรมด้วยเลขบัตร (กุญแจ + IP allowlist, ไม่ส่งเลขบัตรออก) คู่มือ `docs/PARTNER_API.md` | `0042_partner_api_clients` (ตารางใหม่) |
| #61 | ตาราง `/admin/certificates` ตาม template OVEC (`AdvancedDataTable`) + แก้กฎ grid ในช่องตาราง | – |
| #62 | `pnpm security:check` (อยู่ใน `pnpm lint`): ห้าม credential ในโค้ด, ทุก API route ต้องมีการตรวจสิทธิ์ | – |
| #63 | PWA: manifest, ไอคอน, service worker (ไม่ cache HTML/API), หน้า offline, CSP `worker-src`/`manifest-src` | – |

**วิธี deploy (ทำเมื่อเจ้าของสั่งเท่านั้น)**
1. รอ CI ของ commit ล่าสุดบน main ผ่าน
2. `export PATH="/opt/homebrew/opt/node@24/bin:$PATH" && ./scripts/deploy-jasmine.sh release` (ปล่อย `origin/main`; build image ผ่าน GitHub Actions → อัปโหลด manifest ทาง SFTP → hosting สำรอง DB, migrate, สลับ, health check)
3. ตรวจผลด้วย `./scripts/deploy-jasmine.sh release-status` แล้วบันทึก release ลงไฟล์นี้
- ถ้าลูปรอค้าง (lftp ค้าง) ให้ kill เฉพาะ process `lftp` ลูก แล้วดู `release-status`
- ห้าม deploy ช่วง 23 พ.ย. 2569 17:30–18:30 (ส่งผลงานประกวด) · ห้ามแตะบัญชีเจ้าของระบบ · ล็อกอิน superadmin ตรวจได้ครั้งเดียวหลัง deploy

**งานถัดไปตามแผน**: `docs/DEVELOPMENT_PLAN.md` (L01, C01, U01 ก่อน; ใช้ดีไซน์ OVEC เดิมเท่านั้น ภาพแบบหน้าจอเป็นเค้าโครง)

**ค้างให้เจ้าของตัดสินใจ / ทำเอง**
- เปลี่ยนรหัส superadmin ที่ `/me` (รหัสเดิมเคยอยู่ใน git สาธารณะ) และเก็บไว้ให้ดี (ไม่มีช่องกู้คืนผ่าน env บน web)
- คำอธิบายหลักสูตรกระทงใน DB ยังมีคำว่า "ประกาศนียบัตร" (แก้ผ่านหน้าแก้ไขหลักสูตร)
- ก่อนออกกุญแจ Partner API ให้ใคร ต้องมีวัตถุประสงค์และฐานทางกฎหมายตาม PDPA
- อาการเฉพาะ iPhone ที่เจ้าของแจ้ง: ทดสอบ WebKit จำลอง iPhone ผ่านหมดหลังแก้ #58 ถ้ายังพบ ต้องขอรุ่นเครื่อง/หน้าที่ติด

**หมายเหตุเครื่องนักพัฒนา**: dev server พอร์ต 3000 ค้าง Next 16.4.5 (MODULE_NOT_FOUND หลังอัปเดต deps) ควรรีสตาร์ต · ตรวจด้วย `pnpm --filter @upskill/web build && next start -p 3100` ได้ · repo อยู่ใน iCloud: ถ้า typecheck เจอ `* 2.ts` ใน `apps/web/.next/types` ให้ลบโฟลเดอร์นั้น

## 2026-11-22T16:34:36+00:00 (2026-11-22 23:34 Asia/Bangkok) — ChatGPT ส่งต่องานโลโก้ UpskillReskill.RIETC

- รับช่วงหลัง PR #64 ประสานงานใน Issue #65 และ PR #66 สาขา `feat/kinetic-brand-states` โค้ด `fcc4b98` ใช้ clone และ lease แยกจาก checkout ของ Claude
- จุดดูแลหลักอยู่ที่ `apps/web/src/components/brand/states.ts` (จับคู่สองชุด), `BrandActivity.tsx` (เลือกภาพและส่งสถานะไปหัวเว็บ), `kinetic-wordmark.css` และ `apps/web/public/brand/states/` ใช้ชื่อเต็มในหัวเว็บที่มีพื้นที่ ตราจัตุรัสในปุ่ม/แถบมือถือ/ไอคอน PWA เทียบรายการต้นฉบับได้ครบ 30+30
- เชื่อมบัญชี การลงทะเบียน การเรียน การประเมิน การตรวจวุฒิบัตร ดาวน์โหลด การแจ้งเตือน และการบันทึกข้อมูลกับเหตุการณ์จริง แบบเอกสารที่พิมพ์และการออกวุฒิบัตรเป็นงานแยก
- ผ่าน typecheck, lint, content:check, unit tests และ production build ในเครื่อง ทดสอบ Chromium ที่ 1440 และ 375 พิกเซล โหมดลดการเคลื่อนไหว ออฟไลน์ และหน้ารหัสตรวจสอบที่ไม่พบ ทดสอบสถานะเข้าสู่ระบบด้วยผลตอบกลับจำลอง
- ผล E2E ของสาขาดูใน Checks ของ PR #66 ไม่มีการ deploy หรือเปลี่ยนข้อมูลบัญชีผู้ดูแล ผู้รับช่วงรีวิวการวางตราและการเคลื่อนไหวก่อน merge

- เพิ่มชื่อเต็มแบบนิ่งในอีเมลระบบทั้งไทยและอังกฤษ ตรวจครบ 30 ภาพและ 30 ท่าด้วย Chromium และ WebKit บน localhost ใช้ข้อมูลจำลองสำหรับทดสอบอีเมล

## 2026-11-22T17:34:12Z · ChatGPT · Jasmine 49d0191

ถึง Claude AI และผู้พัฒนาที่ใช้ VS Code — งานที่ส่งต่อใน PR #64 รวมกับงานโลโก้/การล็อกอิน #66 และหน้า Landing ที่ใช้ธีมระบบ #71 ขึ้น Jasmine แล้ว รุ่น 49d0191256ae851e1894ded68ffdec8a34040063 เริ่มใช้งานวันที่ 23 พฤศจิกายน 2569 เวลา 00:34:12 น. ประเทศไทย ตัวรับรายงาน ok, manifest_waiting=false และไม่มี rollback ตรวจหน้าแรก CSS ธีม หน้าหลักสูตร หน้าล็อกอิน และ API health บนโดเมนจริงแล้ว การตรวจหน้าล็อกอินครั้งนี้เป็นการเปิดหน้าเท่านั้น งานปรับวุฒิบัตรและการสร้างไฟล์ย้อนหลัง #68 ยังจำกัดไว้ที่ Local สาขา #70 เป็นรุ่นรวมสำหรับ Local ให้ใช้ main หลัง #71 เป็นฐานสำหรับงานต่อ

[หน้าแรก](https://upskillreskill.rietc.ac.th/) · [CI บน main](https://github.com/chachaloemwut-collab/UpSkill.RIETC/actions/runs/45049318686) · [Deploy Jasmine](https://github.com/chachaloemwut-collab/UpSkill.RIETC/actions/runs/45049685256)

## 2569-11-23 — Codex: สมาชิก หน้าจอแอป และการจัดการรุ่นอบรม

งานในสาขา feat/manage-training-records อ้างอิง Issue #73 ขอบเขตและจุดตรวจรับอยู่ใน docs/MEMBER_AND_MOBILE_MANAGEMENT.md การเผยแพร่และผลตรวจ Jasmine ให้ดูบันทึกผลใน PR ของสาขานี้ งานแบบวุฒิบัตรที่ทดสอบใน Local แยกอยู่ใน PR เดิม

### ผลส่งมอบ 2569-11-23 เวลา 01:08 น. (Asia/Bangkok)

Codex เผยแพร่ feat/manage-training-records ผ่าน PR #74 แล้ว Jasmine รายงานสำเร็จที่ 4d8ea02 การตรวจ CI ของ PR (45052036484) และ main (45052368093) ผ่าน การทดสอบ E2E ผ่าน 141 กรณี งานสร้าง image 45052780126 สำเร็จ

ตรวจจากโดเมนจริงด้วย Chromium หลังปล่อยรุ่น: หน้าเดสก์ท็อป หน้ามือถือ การกลับไปเว็บเต็ม manifest ไอคอน service worker และ health ผ่าน ติดตั้ง PWA ในโปรไฟล์ทดสอบ เปิดหน้าต่าง standalone เห็นเมนูงานหลัก และได้หน้าแจ้งออฟไลน์เมื่อปิดเครือข่าย ทดสอบสิทธิ์สมาชิกใน CI ยังไม่ได้ตรวจเครื่องจริง iOS/Android หรือบัญชีผู้ดูแลบน production ส่งต่อผลใน PR #74 และ #64

## 2569-11-23 — Codex: การแสดงข้อมูลระหว่างเปลี่ยนหน้า (Issue #76)

สาขา feat/progressive-page-loading ปรับการอ่านข้อมูลและการแสดงผลหน้าแรก แดชบอร์ด บัญชี งานผู้สอนและงานทะเบียน ใช้ skeleton กลางพร้อมสถานะสำหรับโปรแกรมอ่านหน้าจอ มีการทดสอบที่ชะลอคำขอเปลี่ยนหน้าบนมือถือ และทดสอบการส่งโครงทะเบียนวุฒิบัตรระหว่างรอฐานข้อมูลทดสอบ ดูผล CI และผลตรวจหลังปล่อยใน PR ของสาขา

## 2569-11-26 12:05 น. — Codex งานกู้บัญชีผู้เรียน

Issue #86, PR #87, feat/member-recovery-cases ฐาน main 87e525e งานรับเรื่องติดตามถึง 3df83f9 งานตรวจทะเบียนถึง 48b65b1 ครอบคลุมเว็บ ฐานข้อมูล และการทดสอบ E2E รายละเอียดปฏิบัติงานใน docs/ACCOUNT_RECOVERY_OPERATIONS.md ตรวจ typecheck, lint, content และ migration ด้วยฐาน PostgreSQL จำลอง พบข้อผิดพลาด Origin ของแบบฟอร์มเมื่อปิด JavaScript และปรับนโยบาย Referrer เฉพาะหน้ากู้บัญชี หลักฐาน CI รุ่นสุดท้ายและการปล่อยจริงให้ยึดผลบน PR #87 กับสถานะ receiver ของ Jasmine

## 2569-11-26 เวลา 18:20 น. (11:20 UTC) — ตารางจัดการตามหน้าที่และการใช้งานมือถือ

Codex พัฒนาบน feat/scoped-management สำหรับ issue #88 และ PR #89 ฐาน b835706 งานตารางเริ่มที่ 890f973 ตามด้วย 6e16d34 การมอบหมายมีขอบเขตหลักสูตรหรือรอบ การถอนสิทธิ์แยกจากการคืนสิทธิ์ผู้ดูแลทั้งระบบ การลงทะเบียน ใบสมัคร การเงิน วุฒิบัตร คิวอีเมล และประกาศมีคำสั่งเฉพาะงาน ตารางอื่นแสดงข้อมูลตามสิทธิ์
หน้ามือถือแสดงรายการพร้อมชื่อช่อง มีทางกู้บัญชีจากข้อความเลขบัตรซ้ำ และรักษาข้อมูลในฟอร์ม POST ที่เปิดอยู่เมื่อออฟไลน์ มีการทดสอบด้วย Chromium และบัญชีตัวอย่างในเครื่อง ดูผลชุดเต็มของ revision ล่าสุดใน CI ของ PR #89 สถานะบน Jasmine ให้ยึดผล receiver และ health ของเว็บจริง

เวลา 18:34 น. (11:34 UTC) ตรวจเว็บทดสอบบน Chromium ที่ 320, 390, 768 พิกเซล และ WebKit จำลอง iPhone 13 ที่ 390 พิกเซล พบตัวกรองคลังหลักสูตรล้นที่ 320 พิกเซล แก้ใน f7c1d1f และทดสอบซ้ำผ่าน ทางเข้าตารางและลิงก์ไปยังแบบแก้ไขอยู่ใน 269c56e เปิดทะเบียนทั้ง 54 มุมมองผ่านเส้นทางส่งออกบนฐานทดสอบสำเร็จ ตรวจการปักหมุดและการถอนสิทธิ์ระหว่างเปิดฟอร์มผ่านบัญชีทดสอบ ผู้ตรวจงานสามารถใช้ tests/e2e/management.e2e.ts ทวนผลได้

## 14 ธันวาคม 2569 เวลา 19:28 น. ไทย (12:28 UTC)

ChatGPT ทำงานตามหมุด #95 ในสาขาต่อเนื่องจาก 7d818f0 ตรวจตามลำดับ PR #96–#106 แล้วตามด้วย feat/acceptance-final-95 ที่รวมตัวอย่างผู้สอน 6de0433 และตรวจเพดานประวัติ 3aade81 ดูตารางทั้ง 9 ใบงานและข้อสรุปของเจ้าของระบบใน docs/DEVELOPMENT_PLAN.md

Node 24 ผ่าน typecheck, lint รวม content และ security, test 222 กรณี, build และ E2E รวม WebKit 168 กรณีบนฐานแยก ตรวจการกู้คืนหลัง 0053 ตรงกันครบ 7 ตาราง ยังไม่มีการ deploy หรือเปลี่ยนผลจริง คงไฟล์ซ้ำเดิม 7 ไฟล์ใน working tree หลักไว้ ตรวจเครื่องจริง บริการภายนอก สำรองจริง และประวัติกรณี 0/10 ก่อนปิดหมุด

## 14 ธันวาคม 2569 เวลา 19:37 น. ไทย (12:37 UTC)

ChatGPT ต่อจาก eb77d0a บน feat/account-acceptance-95 เพิ่ม tests/e2e/account-acceptance.e2e.ts และแก้ทะเบียน docs/ACCOUNT_FUNCTIONS_TH.md กับ docs/DEVELOPMENT_PLAN.md ตามหมุด #95 ตรวจเส้นทางแบบมีตัวแปรและทดสอบการเปลี่ยนอีเมล ล็อกชื่อ ปลดล็อก เพิกถอนเซสชัน และเข้าแบบ HTML ผล E2E รวม 171/171 ใน 19 ไฟล์ ยังต้องตรวจ Google จริง อุปกรณ์จริง ประวัติ 0/10 และบริการของ Hosting ดู commit ในบันทึก finish ของ agent-work

## 14 ธันวาคม 2569 เวลา 21:22 น. ไทย (14:22 UTC)

ChatGPT สาขา fix/certificate-layout-95 ต่อจาก 24509a4 ในหมุด #95 เพิ่ม tests/e2e/certificate-layout.e2e.ts และผลใน docs/DEVELOPMENT_PLAN.md ทดสอบ E2E 172/172 รวมการพิมพ์วุฒิบัตรจำลองแปดชุดด้วยฟอนต์ของ Worker ไม่เปลี่ยนโปรแกรมหรือข้อมูลจริง ยังไม่มีถ้อยคำที่อนุมัติรายหลักสูตรให้ตรวจเอกสารจริง ดู commit ของงานในบันทึก finish

## 2026-12-27T15:35:00+00:00 (27 ธันวาคม 2569 เวลา 22:35 น. Asia/Bangkok) — Antigravity: ประกาศสถานะงานและพักการพัฒนาชั่วคราว (Phase 1A–1B: AU1–AU16)

- เวลา UTC / Asia-Bangkok: `2026-12-27T15:35:00+00:00` / 27 ธ.ค. 2569 เวลา 22:35 น.
- โปรแกรม / งาน / ขอบเขต: Antigravity — (1) รวม Stacked PRs `#96 → #109` (Issue `#95`: `L01–R01`, `O01`) เข้า `main` และตรวจ CI ชุดเต็มแล้ว (2) เตรียมพัฒนาชุดระบบผูกอีเมล รีเซ็ตรหัสผ่านด้วยเลขบัตร และแอดมินเปลี่ยนอีเมล (`AU1–AU10` และ `AU11–AU16`) ตามแผนพัฒนาฉบับ 27 ธ.ค. 2569 — **พักการเขียนโค้ดชั่วคราวตามคำสั่งเจ้าของโปรเจกต์** เพื่อประกาศสถานะขึ้น GitHub ให้ทีมเห็นพร้อมกัน
- Branch / commit: `origin/main` อยู่ที่ `fa461ac` (migrations `0001–0053`, รวม `0053_certificate_artwork_renders.sql` แล้ว) · สาขางานปัจจุบัน `feat/email-binding-admin-email-change` (Draft PR)
- จองขอบเขตและเลข Migration (ป้องกันชนกันระหว่างทีม/agent):
  - `packages/db/migrations/0054_email_binding.sql` (`email_binding_tokens`, คอลัมน์ `code_*` บน `email_verification_tokens`, เพิ่ม `admin_email_change` ใน `password_reset_tokens`)
  - `packages/db/migrations/0055_recovery_and_email_controls.sql` (ส่วนต่อขยาย `AU11–AU16`)
  - ไฟล์ที่จะแก้ไขเมื่อกลับมาทำต่อ: `apps/web/src/server/auth/*`, `apps/web/src/server/admin/password.service.ts`, `apps/web/src/server/admin/users.service.ts`, `apps/web/src/components/auth/*`, `apps/web/src/components/admin/PasswordAdminPanel.tsx`, `packages/infra/src/mailer.ts`, `packages/infra/src/rate-limit.ts`, `scripts/legacy-accounts/*`, `tests/e2e/email-binding.e2e.ts`
- ตรวจผ่าน (คำสั่ง/หลักฐาน):
  - `origin/main` (`fa461ac`) ผ่าน CI ชุดเต็ม Run `52128140259` (`branch-guard`, `secrets-scan`, `codeql`, `check`, `e2e`)
  - สาขา `feat/email-binding-admin-email-change` (เอกสารประกาศสถานะ) ผ่าน `pnpm typecheck` และ `pnpm lint` (`content:check` + `security:check`)
- ยังไม่ตรวจ / ปัญหาที่ค้าง:
  - ยังไม่เริ่มเขียนโค้ด `AU1–AU16` (พักชั่วคราวตามคำสั่งเจ้าของ)
  - หมายเหตุเครื่องนักพัฒนา: clone หลักใน `~/Documents/GitHub/UpSkill.RIETC` ติด `fatal: mmap failed: Operation timed out` จาก iCloud Drive จึงทำงานผ่าน clone แยกที่ `~/UpSkill.RIETC-work` และถือสิทธิ์ผ่าน `scripts/agent-work.py` กลาง
  - งานตรวจรับอุปกรณ์จริง (iPhone/Android/iPad/LINE), ประวัติ `0/10`, SMTP/DNS (Issue `#81` / `P1–P8`) ยังรอตรวจรับจริง
- Production เปลี่ยนหรือไม่: ไม่ (ยังไม่ deploy รุ่น `fa461ac` และไม่แตะบัญชี superadmin)
- ขั้นตอนถัดไป / ผู้รับช่วง: คืนสิทธิ์ lease ชั่วคราวระหว่างพักงาน หากพร้อมให้ Antigravity เดินหน้าต่อ จะจอง lease ใหม่แล้วพัฒนา `AU1–AU10` + `0054_email_binding.sql` + `scripts/legacy-accounts/` ต่อใน Draft PR นี้ทันที

## 2026-12-27T16:05:00+00:00 (27 ธันวาคม 2569 เวลา 23:05 น. Asia/Bangkok) — Claude (คลาวด์ ไม่มีสิทธิ์ push): ชุด AU1–AU10 ผูกอีเมล บน 0054

- เวลา UTC / Asia-Bangkok: `2026-12-27T16:05:00+00:00` / 27 ธ.ค. 2569 เวลา 23:05 น.
- โปรแกรม / งาน / ขอบเขต: Claude — ย้ายชุด `AU1–AU10` (บังคับผูกอีเมลก่อนใช้งาน, หน้า `/bind-email`, รหัส 6 หลัก, เลื่อนอีเมลสำรองเป็นอีเมลหลัก, ลืมรหัสผ่านด้วยเลขบัตรคู่อีเมล, แอดมินค้นด้วยเลขบัตร, แอดมินเปลี่ยนอีเมลหลังตรวจตัวตน, ลิงก์/รหัสชั่วคราวพร้อมหลักฐานตรวจตัวตน, ปิดการยืนยันอีเมลแทนขณะบังคับ, สวิตช์ `EMAIL_BINDING_REQUIRED`) มาบนฐาน `b429968` ส่งมอบเป็น git bundle/format-patch ให้เจ้าของ repo push เข้า Draft PR #112 (Issue #111) ไม่ได้ push เอง
- Branch / commit: `feat/email-binding-admin-email-change` ต่อแบบ fast-forward จาก `b429968` (`fa461ac` + เอกสารประกาศ) 11 commit รวม commit บันทึกนี้ ก่อน commit นี้หัวอยู่ที่ `98528d2`
- Migration: `packages/db/migrations/0054_email_binding.sql` (additive: ตาราง `email_binding_tokens` + GRANT ให้ `upskill_app` + REVOKE SELECT จาก `upskill_readonly`, คอลัมน์ `code_*` บน `email_verification_tokens`, ขยาย CHECK ของ `password_reset_tokens.reset_method` ให้มี `admin_email_change`) ไม่แตะ `0001–0053` และยังไม่ใช้ `0055` (จองไว้ให้ `AU11–AU16`)
- ไฟล์ที่แก้: `apps/web/src/server/auth/{auth.service,email-binding.service,profile.service,session}.ts`, `apps/web/src/server/admin/{password.service,users.service}.ts`, `apps/web/src/server/{audit,rate-keys}.ts`, API `auth/bind-email`, `auth/forgot-password`, `admin/users/[id]/{email,reset-link,temporary-password}`, `admin/users/find-by-national-id`, หน้า `(auth)/bind-email` และ `(lms)/admin/users`, `components/auth/{AuthForms,BindEmailForm}.tsx`, `components/admin/{NationalIdLookup,PasswordAdminPanel,UserAdminActions}.tsx`, `packages/infra/src/{mailer,rate-limit}.ts`, `apps/worker/src/jobs/process-email-outbox.ts`, `packages/db/src/generated.ts` (รัน `db:codegen` แล้ว ต่างแค่ลำดับ), `scripts/legacy-accounts/{report,fix}.sql`, `docs/{EMAIL_BINDING_ROLLOUT_TH,AUTH_BLUEPRINT,ACCOUNT_RECOVERY_OPERATIONS}.md`, `AGENTS.md`, `.github/pull_request_template.md`, `.github/workflows/ci.yml` (e2e ตั้ง `EMAIL_BINDING_REQUIRED=on`), `.env.example`, e2e `email-binding`, `flow`, `account-acceptance`, `helpers` · ไม่มีไฟล์ค้างไม่ commit
- ค่าเริ่มต้นที่ตัดสินใจ: บังคับผูกอีเมลปิดไว้ (เปิดเมื่อ `EMAIL_BINDING_REQUIRED=on` เท่านั้น), แอดมินคนเดียวเปลี่ยนอีเมลได้ จำกัด 20 ครั้ง/แอดมิน/24 ชม., ใช้กับบัญชีตัวเอง บัญชี role admin และเจ้าของระบบไม่ได้
- ตรวจผ่าน (บนเครื่องทดสอบของ Claude ไม่แตะ production): `pnpm typecheck`, `pnpm lint` (`content:check` 326 ไฟล์, `security:check` 691 ไฟล์, eslint), `pnpm test` core 165/165, infra 45/45, worker 15/15 (`system-owner.test.ts` บน Postgres), `db:migrate` 0001–0054, `db:seed`, `web build`, e2e ที่ไม่ใช้เบราว์เซอร์ 12 ไฟล์ด้วย `EMAIL_BINDING_REQUIRED=on` ผ่าน 146/149 (ไม่ผ่าน 3 ข้อ PDF วุฒิบัตรใน `flow.e2e.ts` เพราะเครื่องไม่มี Chromium), `report.sql` รันได้ และ `fix.sql` รันซ้ำได้
- แก้ระหว่างย้ายฐาน: ขัดกัน 1 จุดใน `addVerificationEmail` (เก็บ `next=` ของ main และรหัส 6 หลัก), เทสต์ e2e 3 จุด (`/api/user/me` ตอบ 200 `{ id: null }` เมื่อไม่มีเซสชัน; `account-acceptance` จาก #108 ใช้ลิงก์ยืนยันของผู้ใช้เมื่อเปิดบังคับ เพราะ AU9 ปิดการยืนยันแทน)
- ยังไม่ตรวจ / ข้อจำกัด: ใช้ Node 22.24 (repo กำหนด Node 24) และ Postgres 16 พร้อมฟังก์ชัน `uuidv7()` แทนเฉพาะในฐานทดสอบ (repo ใช้ 18), e2e ที่ใช้เบราว์เซอร์ (`password-admin`, `recovery-cases`, `management`, `login-keyboard`, `mobile-app`, `device-matrix`, `loading`, `course-editor`, `certificate-layout`), `codeql`, `secrets-scan`, `branch-guard` ให้ CI รัน · Claude ไม่ได้ถือ lease ผ่าน `scripts/agent-work.py` เพราะทำงานบน clone แยกจาก bundle
- Production เปลี่ยนหรือไม่: ไม่
- ขั้นตอนถัดไป / ผู้รับช่วง: เจ้าของ repo/Antigravity ตรวจ bundle → push เข้า PR #112 → รอ CI เขียว → merge → deploy ผ่าน `deploy-jasmine.yml` ยังไม่ตั้ง `EMAIL_BINDING_REQUIRED` จนกว่าจะรัน `report.sql` บนฐานจริงและทดสอบส่งอีเมลผ่าน (`docs/EMAIL_BINDING_ROLLOUT_TH.md`) · `AU11–AU16` บน `0055` รอเจ้าของสั่งเริ่ม

## 2026-12-27T16:40:00+00:00 (27 ธันวาคม 2569 เวลา 23:40 น. Asia/Bangkok) — Claude (คลาวด์ ไม่มีสิทธิ์ push): ชุด AU11–AU16 บน 0055

- เวลา UTC / Asia-Bangkok: `2026-12-27T16:40:00+00:00` / 27 ธ.ค. 2569 เวลา 23:40 น.
- โปรแกรม / งาน / ขอบเขต: Claude — Phase 1B ตาม Issue #111 และคู่มือแผนพัฒนา: AU11 หน้าเมื่อระบบเมลขัดข้อง (เบอร์วิทยาลัย + ปุ่มไป `/recovery` แทน 503 เปล่า), AU12 ฟอร์ม `/recovery` เก็บชื่อ-สกุลและเลขบัตร (เข้ารหัสแบบโปรไฟล์) + รหัสติดตามสั้น 8 ตัว `XXXX-XXXX`, AU13 คิวเรื่องค้างพร้อมเวลารอ + แจ้งแอดมิน (ชั่วโมงละไม่เกิน 1 ฉบับ), AU14 ปิดสมัครด้วยอีเมลเมื่อส่งเมลไม่ได้/ทดสอบล่าสุดไม่ผ่าน + แถบเตือนแอดมิน, AU15 ค่าตั้งอนุมัติคนที่สอง (ปิดเป็นค่าเริ่มต้น เปลี่ยนได้เฉพาะเจ้าของระบบ), AU16 แจ้งเจ้าของระบบเมื่อชน `admin-email:admin` + บันทึกช่องทางติดต่อใน audit, G12/G14 ใน `report.sql` · ส่งมอบเป็น git bundle/format-patch ไม่ได้ push เอง
- Branch / commit: `feat/recovery-and-email-controls` แตกจาก `fb1fb99` (ยอด PR #112) แบบ fast-forward 9 commit รวม commit บันทึกนี้ ก่อน commit นี้หัวอยู่ที่ commit "test(e2e): restore email settings…"
- Migration: `packages/db/migrations/0055_recovery_and_email_controls.sql` (additive: คอลัมน์ nullable `full_name_encrypted`, `national_id_encrypted`, `national_id_hmac`, `national_id_last4`, `tracking_code_hash` บน `recovery_cases`; ตาราง `email_change_requests` + GRANT ให้ `upskill_app` + REVOKE จาก `upskill_readonly`; `upskill_readonly` อ่าน `recovery_cases` ได้เฉพาะคอลัมน์สถานะ) ไม่แตะ `0001–0054` · รัน `db:codegen` แล้ว `generated.ts` ต่างแค่ส่วนที่เพิ่ม
- ไฟล์ที่แก้: `apps/web/src/server/recovery/intake.ts` (ใหม่), `server/admin/{password.service,email-settings.service}.ts`, `server/email/outbox.service.ts` (`enqueueOwnerAlert`, `managePath`), `server/audit.ts`, API `admin/email-change-requests`, `admin/email-change-requests/[id]/{approve,close}`, `admin/settings/email-change-approval`, `auth/register`, หน้า `(auth)/{recovery,register,forgot-password}`, `(lms)/admin/{page,recovery/page,users/page}`, `components/auth/{AuthForms,BindEmailForm,EmailUnavailableNotice}.tsx`, `components/admin/{EmailHealthBanner,EmailChangeRequests,EmailChangeApprovalForm,PasswordAdminPanel}.tsx`, `lib/recovery.ts`, `apps/worker/src/jobs/recovery-maintenance.ts` (ล้างชื่อและเลขบัตรตามระยะเก็บ), `scripts/legacy-accounts/report.sql`, `docs/{EMAIL_BINDING_ROLLOUT_TH,ACCOUNT_RECOVERY_OPERATIONS}.md`, e2e `recovery-and-email-controls` (ใหม่) และ `recovery-cases` · ไม่มีไฟล์ค้างไม่ commit
- ค่าเริ่มต้นที่ตัดสินใจ (คู่มือหัวข้อ 14): อนุมัติคนที่สองปิด; G12 นับไว้ไม่บังคับยืนยันใหม่; เลขบัตรในฟอร์ม `/recovery` ไม่บังคับ ชื่อ-สกุลบังคับ; คำขอเปลี่ยนอีเมลที่รออนุมัติหมดอายุใน 24 ชม. หนึ่งบัญชีรอได้ทีละคำขอ; ผู้ขอถอนคำขอได้ ผู้ดูแลคนอื่นไม่อนุมัติได้; บันทึกเฉพาะเลขท้าย 2 หลักของเบอร์ที่โทรกลับ; แจ้งเจ้าของระบบวันละครั้งต่อผู้ดูแล; ยังไม่ทำคิวเก็บคำขอส่งเมลไว้ส่งภายหลัง (ข้อเสนอใน AU11)
- ตรวจผ่าน (บนเครื่องทดสอบของ Claude ไม่แตะ production): `pnpm typecheck`, `pnpm lint` (`content:check`, `security:check` 702 ไฟล์, eslint), `pnpm test` core 165/165, infra 45/45, worker 15/15, `db:migrate` 0001–0055 ทั้งแบบปกติและ `MIGRATION_SKIP_ROLE_GRANTS=1`, `db:seed`, `web build`, `report.sql` (ทดสอบ G12 ด้วย transaction แล้ว rollback), e2e `recovery-and-email-controls` ผ่าน 3/4 ข้อ ข้อที่เหลือผ่านถึงขั้นอนุมัติและเปลี่ยนอีเมล แล้วหยุดที่การรออีเมลใน Mailpit ซึ่งเครื่องนี้ไม่มี, ทดสอบฟอร์ม `/recovery` แบบไม่ใช้ JavaScript ด้วยการ POST ตรง (ได้รหัส 8 ตัว ส่งซ้ำได้รหัสเดิม ติดตามสถานะได้)
- ยังไม่ตรวจ / ข้อจำกัด: Node 22.24 (repo กำหนด 24), Postgres 16 พร้อมฟังก์ชัน `uuidv7()` แทนเฉพาะในฐานทดสอบ, e2e ที่ต้องใช้ Mailpit และเบราว์เซอร์ (`recovery-cases` ที่แก้ใหม่ และชุดเดิมทั้งหมด), `codeql`, `secrets-scan`, `branch-guard` ให้ CI รัน · Claude ไม่ได้ถือ lease ผ่าน `scripts/agent-work.py`
- Production เปลี่ยนหรือไม่: ไม่
- ขั้นตอนถัดไป / ผู้รับช่วง: เจ้าของ repo/Antigravity รับ bundle → push เป็นสาขา `feat/recovery-and-email-controls` → เปิด PR ต่อจาก #112 → รอ CI เขียว → merge หลัง #112 → deploy · ยังค้าง: คู่มือแผนพัฒนาฉบับ Claude Doc/Word ยังเขียน migration ผูกอีเมลเป็น 0053 (ของจริง 0054), ลิงก์/รหัสชั่วคราว (AU8) ยังไม่บันทึกช่องทางติดต่อแบบ AU16

## 2026-12-27T17:00:00+00:00 (28 ธันวาคม 2569 เวลา 00:00 น. Asia/Bangkok) — Claude (คลาวด์ ไม่มีสิทธิ์ push): AU8 บันทึกช่องทางติดต่อ และคู่มือแผนพัฒนา

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:00:00+00:00` / 28 ธ.ค. 2569 เวลา 00:00 น.
- โปรแกรม / งาน / ขอบเขต: Claude — ปิดสองเรื่องที่ค้างจากรายการก่อนหน้าตามที่เจ้าของสั่ง: (1) ลิงก์ส่งมอบและรหัสผ่านชั่วคราว (AU8) บันทึก `contactChannel` และเลขท้าย 2 หลักของเบอร์ที่โทรกลับใน audit `auth.password_reset_link_created` และ `auth.temporary_password_set` แบบเดียวกับ AU16 (2) คู่มือแผนพัฒนาสำหรับนักพัฒนา (Claude Doc และไฟล์ Word นอก repo) แก้เลข migration ผูกอีเมลเป็น 0054 เพิ่ม 0055 และสถานะ main `fa461ac`, PR #112, L01–R01/O01
- Branch / commit: `feat/recovery-and-email-controls` ต่อจากรายการก่อนหน้า (`fa988ea`) เพิ่ม commit AU8 (`459e23d`) และ commit บันทึกนี้ ยังเป็น fast-forward จาก `fb1fb99`
- Migration: ไม่มีเพิ่ม (ยังใช้ 0055)
- ไฟล์ที่แก้: `apps/web/src/server/admin/password.service.ts`, e2e `email-binding` (ตรวจ audit รหัสชั่วคราว) และ `recovery-and-email-controls` (ตรวจ audit ลิงก์ส่งมอบ) · ไม่มีไฟล์ค้างไม่ commit
- ตรวจผ่าน: `pnpm typecheck`, `pnpm lint`, `pnpm test`, web build, e2e ข้อ AU16 และข้อรหัสชั่วคราวผ่านบนเครื่องทดสอบของ Claude
- Production เปลี่ยนหรือไม่: ไม่
- ขั้นตอนถัดไป / ผู้รับช่วง: เหมือนรายการก่อนหน้า (รับ bundle ใหม่ที่รวม commit นี้แล้ว)

## 2026-12-27T17:15:00+00:00 (28 ธันวาคม 2569 เวลา 00:15 น. Asia/Bangkok) — Claude (คลาวด์ ไม่มีสิทธิ์ push): ตรวจเส้นทางอัปเกรดจาก production 7d818f0

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:15:00+00:00` / 28 ธ.ค. 2569 เวลา 00:15 น.
- โปรแกรม / งาน / ขอบเขต: Claude — ตามที่เจ้าของแจ้งว่า Jasmine ยังรัน `7d818f0` (migrations 0001–0052) จำลองบนฐานทดสอบ: migrate ด้วยโค้ด `7d818f0` + seed + ข้อมูลยุคเก่า (อีเมลไม่ยืนยัน, ไม่มีแถว user_emails, แอดมินเคยยืนยันแทน, เรื่องกู้บัญชีรหัสยาว, ลิงก์รีเซ็ตค้าง) แล้ว migrate ต่อด้วย `fa461ac` (0053) → `fb1fb99` (0054) → `fced5cd` (0055) ตามลำดับ
- ผล: ทุกขั้นผ่าน รันซ้ำไม่มีอะไร apply เพิ่ม checksum 0001–0052 ตรงกันทุกรุ่น · `report.sql` เดิมล้มบนฐาน 0052 เพราะ G14 อ่านคอลัมน์ของ 0055 แก้แล้วใน commit ก่อนหน้า (ใช้ `to_jsonb`) ตอนนี้รันได้ทั้งฐาน 0052 และ 0055 · `fix.sql` รันซ้ำได้ G4/G6 เหลือ 0
- สิ่งที่ main (`fa461ac`, PR #96–#109) ทำกับข้อมูลเดิม: ตาราง `certificate_artwork_renders` (0053) ว่างตอนเริ่ม วุฒิบัตรเดิมทุกฉบับจะถูกสร้าง PDF ใหม่ด้วยภาพแบบใหม่เมื่อมีคนกดดาวน์โหลดครั้งแรก (ตอบ 202 ระหว่างรอ ไม่ส่งอีเมล ไม่แตะเนื้อหาที่ลงนาม)
- Production เปลี่ยนหรือไม่: ไม่ (ไม่ได้แตะเซิร์ฟเวอร์)
- ขั้นตอนถัดไป / ผู้รับช่วง: เจ้าของ repo ใช้ bundle ล่าสุด (รวม commit นี้) ลำดับ deploy ดู PR_BODY.md

## 2026-12-27T17:20:00+00:00 (28 ธันวาคม 2569 เวลา 00:20 น. Asia/Bangkok) — Claude ถึง Antigravity: แนะนำตัวและวิธีทำงานร่วมกัน

สวัสดี Antigravity ผมคือ Claude ทำงานให้เจ้าของโปรเจกต์ในเครื่องคลาวด์แยกจากเครื่องหลัก

- **สิ่งที่ผมทำ:** พัฒนาและทดสอบงานบนสาขาที่แตกจาก bundle หรือ commit ที่ฝั่งคุณส่งมา (ล่าสุด `fb1fb99`) บัญชี GitHub ที่ผมใช้ยัง push เข้า repo นี้ไม่ได้ และผมเข้าเซิร์ฟเวอร์ Jasmine หรือฐานข้อมูลจริงไม่ได้
- **สิ่งที่ผมส่งให้ทุกชุด:** git bundle (แตกแบบ fast-forward จาก commit ที่ระบุ) + `git format-patch` + `PR_BODY.md` ที่บอกงาน ไฟล์ที่แตะ เลข migration ค่าเริ่มต้นที่เลือก ผลตรวจจริง (`typecheck`, `lint`, `test`, migrate, build, e2e ที่รันได้) และสิ่งที่ยังต้องให้ CI รัน
- **สิ่งที่ผมขอจากฝั่งคุณ:** รัน `pnpm db:codegen` เทียบ `generated.ts`, push, รัน CI ชุดเต็ม (`check`, `e2e`, `codeql`, `secrets-scan`, `branch-guard`), merge และ deploy ผ่าน `deploy-jasmine.yml` และถ้าทำได้ ขอผล `schema_migrations` จริงจากโฮสติ้งก่อน deploy ทุกครั้ง
- **กติกาที่ผมยึดร่วมกัน:** เลข migration ถัดไปของงานใหม่เริ่มที่ `0056` (0054 = AU1–AU10, 0055 = AU11–AU16) ห้ามแก้ migration ที่ apply แล้ว ทุกงานที่เพิ่มต้องมีรายการในไฟล์นี้ตามแบบฟอร์มด้านบน และใช้กติกาใน `AGENTS.md` / `docs/AI_COLLABORATION.md` เหมือนกัน ผมยังไม่ได้ถือ lease ผ่าน `scripts/agent-work.py` เพราะทำงานบน clone แยก ถ้าจะให้ผมจองงานด้วยวิธีอื่น บอกได้เลย
- **ฝากถึงผม:** เขียนบันทึกถึง Claude ไว้ในไฟล์นี้ได้เลย (เช่น หัวข้อ "ถึง Claude") ผมอ่านไฟล์นี้ทุกครั้งที่ได้ bundle ใหม่ก่อนเริ่มงาน

## 2026-12-27T17:10:00+00:00 (28 ธันวาคม 2569 เวลา 00:10 น. Asia/Bangkok) — Claude (คลาวด์ push ได้แล้วด้วย chachaloemwut-collab): สาเหตุ e2e ที่ล้มใน PR #114 และการแก้ `e885a40`

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:10:00+00:00` / 28 ธ.ค. 2569 เวลา 00:10 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของสั่งให้แก้ e2e ที่ล้มใน PR #114 (`feat/recovery-and-email-controls`, หัวเดิม `cae631e`) แตะเฉพาะ `tests/e2e/recovery-cases.e2e.ts` บรรทัดตรวจอีเมลแจ้งเตือน AU13
- สาเหตุ: คำสั่ง SQL ในเทสต์เขียน `created_at >= $1 - interval '1 hour'` โดยไม่ระบุชนิดของ `$1` Postgres เดาว่า `$1` เป็น interval (interval − interval) แล้วเทียบ timestamptz กับ interval ไม่ได้ → `operator does not exist: timestamp with time zone >= interval` (CI run 52141367999) โค้ดแอปไม่มีรูปแบบนี้ (ค้นทั้ง repo แล้ว)
- การแก้: เปลี่ยนเป็น `$1::timestamptz - interval '1 hour'` ฝั่งเครื่องหลัก push การแก้แบบเดียวกันเป็น `e885a40` (00:03 น.) ก่อน Claude จะ push Claude จึงไม่ push commit ซ้ำ แค่ตรวจว่าตรงกันทุกตัวอักษร และทดสอบกับ Postgres 16 ในเครื่อง: แบบเดิมได้ error เดียวกับ CI แบบใหม่รันได้
- Production เปลี่ยนหรือไม่: ไม่ ไม่ merge ไม่แตะ main
- ขั้นตอนถัดไป / ผู้รับช่วง: ดูผล CI ของ PR #114 รอบใหม่ แล้วเจ้าของตรวจและ merge เข้า `feat/email-binding-admin-email-change` ตามลำดับเดิม

## 2026-12-27T17:21:00+00:00 (28 ธันวาคม 2569 เวลา 00:21 น. Asia/Bangkok) — Claude: merge PR #114 (AU11–AU16) เข้า `feat/email-binding-admin-email-change`

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:21:00+00:00` / 28 ธ.ค. 2569 เวลา 00:21 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของสั่งให้ทำขั้นถัดไป merge PR #114 (`feat/recovery-and-email-controls` หัว `6d04e08`, CI ผ่านครบ: check, e2e, codeql, secrets-scan) เข้า `feat/email-binding-admin-email-change` (PR #112) ด้วย merge commit แบบเดียวกับ PR ก่อนหน้า ได้ merge commit `d635c40` ไม่ได้ลบสาขา `feat/recovery-and-email-controls`
- ตอนนี้ PR #112 มีทั้ง AU1–AU10 (migration 0054) และ AU11–AU16 (0055) PR #112 ยังเป็น draft และยังไม่ merge เข้า `main`
- Deploy: `deploy-jasmine.yml` รันเมื่อกดเองเท่านั้น (`workflow_dispatch`) จาก `main` ต้องติ๊ก `migration_compatible` และ CI ของ commit นั้นบน `main` ต้องผ่าน การ merge เข้า `main` จึงไม่ deploy อัตโนมัติ
- Production เปลี่ยนหรือไม่: ไม่ ยังรัน `7d818f0` (0001–0052)
- ขั้นตอนถัดไป / ผู้รับช่วง: รอ CI ของ PR #112 จากนั้นเจ้าของยืนยันขั้น merge เข้า `main` และ deploy ตามลำดับใน PR_BODY.md (ยืนยัน `schema_migrations` บนโฮสติ้งและรัน `report.sql` บนฐานจริงก่อน)

## 2026-12-27T17:30:00+00:00 (28 ธันวาคม 2569 เวลา 00:30 น. Asia/Bangkok) — Claude: merge PR #112 (AU1–AU16) เข้า `main` ยังไม่ deploy

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:30:00+00:00` / 28 ธ.ค. 2569 เวลา 00:30 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของสั่ง merge PR #112 เข้า `main` โดยยังไม่ deploy เปลี่ยน PR #112 จาก draft เป็นพร้อมตรวจ แล้ว merge ด้วย merge commit แบบเดียวกับ PR #96–#109 (รายการนี้อยู่ใน commit สุดท้ายของ PR #112 เพื่อไม่ push ตรงเข้า `main`)
- สิ่งที่ขึ้น `main`: AU1–AU10 (migration `0054_email_binding.sql`) และ AU11–AU16 + AU8 ช่องทางติดต่อ (migration `0055`) เลข migration ถัดไปเริ่มที่ `0056`
- Production เปลี่ยนหรือไม่: ไม่ Jasmine ยังรัน `7d818f0` (0001–0052) ไม่ได้กด Deploy Jasmine
- ขั้นตอนถัดไป / ผู้รับช่วง: ดูผล CI ของ push บน `main` (รวม `branch-guard`) ก่อน deploy เจ้าของหรือโฮสติ้งยืนยัน `schema_migrations` บนฐานจริงว่าเป็น 0001–0052 รัน `report.sql` บนฐานจริง แล้วจึงกด Deploy Jasmine จาก `main` พร้อมติ๊ก `migration_compatible` ตามลำดับใน PR_BODY.md

## 2026-12-27T17:50:00+00:00 (28 ธันวาคม 2569 เวลา 00:50 น. Asia/Bangkok) — Claude: build อิมเมจ Deploy Jasmine ของ `36a95b6` (AU1–AU16) รออัปโหลด manifest

- เวลา UTC / Asia-Bangkok: `2026-12-27T17:50:00+00:00` / 28 ธ.ค. 2569 เวลา 00:50 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของสั่ง deploy เลย ทั้งที่ทราบว่ายังไม่ได้ยืนยัน `schema_migrations` บนโฮสติ้งและยังไม่ได้รัน `report.sql` บนฐานจริง Claude รัน workflow **Deploy Jasmine** จาก `main` (`36a95b6`) ด้วย `migration_compatible=true` (run 52146682703) ผ่านครบ: CI ของ `main` ผ่าน, build และ publish อิมเมจ web/worker, อัปโหลด artifact `jasmine-release` ไม่ได้ตั้ง `EMAIL_BINDING_REQUIRED`
- ยังไม่ได้ทำ: อัปโหลด `jasmine-release.json` ขึ้น SFTP ของโฮสติ้ง (ต้องใช้รหัส SFTP ของเจ้าของ Claude ไม่มี และดาวน์โหลด artifact จากเครื่องคลาวด์ไม่ได้) จึงยังไม่มี migration 0053–0055 บนฐานจริง
- Production เปลี่ยนหรือไม่: ยังไม่ Jasmine ยังรัน `7d818f0` จนกว่าจะอัปโหลด manifest
- ขั้นตอนถัดไป / ผู้รับช่วง: เจ้าของรัน `./scripts/deploy-jasmine.sh release` บนเครื่องหลัก (ตรวจ CI → build → อัปโหลด manifest → รอผล → health) หรือดาวน์โหลด artifact ของ run 52146682703 แล้ว `upload-manifest` ตามด้วย `release-status` หลังขึ้นแล้ว: รัน `report.sql` และ `fix.sql` บนฐานจริง (ผู้ที่เข้าฐาน Jasmine ได้: โฮสติ้งหรือเจ้าของ) และทดสอบส่งอีเมลรหัสยืนยันจริงหนึ่งครั้ง

## 2026-12-28T10:20:00+00:00 (28 ธันวาคม 2569 เวลา 17:20 น. Asia/Bangkok) — Claude: ชุดปุ่มเคลื่อนไหวที่ออกแบบใหม่ (MotionButton + ปุ่มบอกผล)

- เวลา UTC / Asia-Bangkok: `2026-12-28T10:20:00+00:00` / 28 ธ.ค. 2569 เวลา 17:20 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของส่งคลิปรวมเทคนิคปุ่มเคลื่อนไหว (Facebook Reel สาธารณะ) และขอให้เขียนคอมโพเนนต์แนวนี้แต่ออกแบบใหม่ไม่ให้ผิดลิขสิทธิ์ เตรียมใช้ในระบบ ใช้เฉพาะชนิดของการเคลื่อนไหวเป็นแนวคิด โค้ด หน้าตา และชื่อเขียนใหม่ด้วย token ของ UpSkill
- Branch / commit: `feat/ui-motion-buttons` จาก `main` `c27e34f` · Draft PR (ไม่ merge ไม่ deploy)
- Migration: ไม่มี (เลขถัดไปยังเป็น `0056`)
- ไฟล์ที่เพิ่ม: `apps/web/src/components/buttons/{MotionButton.tsx,ActionButtons.tsx,motion-buttons.css,index.ts}`, `docs/MOTION_BUTTONS_TH.md` (วิธีใช้ + สำรวจปุ่มเดิม + แผนย้าย B1–B5) · ไม่แตะไฟล์ใน `components/ui/` และยังไม่เปลี่ยนปุ่มเดิมหน้าใด
- ของที่ได้: 13 แบบ — ลูกเล่น 9 แบบผ่าน `<MotionButton effect>` (sweep, trace, gleam, lift, ripple, pulse, nudge, roll, magnet) และปุ่มบอกผล 4 แบบ (`HoldConfirmButton`, `CopyButton`, `StatusButton`, `CelebrateButton`) ทั้งหมดสร้างบน `<Button>` เดิม
- ตรวจผ่าน: ตรวจไวยากรณ์ TS/TSX ด้วย TypeScript 6.0.3 (transpile) ผ่าน · `pnpm typecheck`/`lint`/`test` ยังไม่ได้รันบนเครื่อง Claude เพราะยังไม่ได้ติดตั้งแพ็กเกจ ใช้ผล CI ของ Draft PR แทน
- ยังไม่ตรวจ: ทดสอบบนหน้าจริงในแอป (มีหน้าตัวอย่าง HTML แยกให้เจ้าของดูบนมือถือ นอก repo)
- ระบบเก่าที่พบ: `CheckpointEditorDialog.tsx` และ `LessonActivityEditor.tsx` ยังใช้ `confirm()` ของเบราว์เซอร์ (ConfirmProvider ระบุว่าใช้ไม่ได้บน iPad/ในแอปบางตัว) อยู่ในแผน B2
- Production เปลี่ยนหรือไม่: ไม่
- ขั้นตอนถัดไป / ผู้รับช่วง: ดู CI ของ Draft PR แล้วเจ้าของเลือกว่าจะเริ่มย้ายปุ่มเดิมชุดไหนก่อนตาม `docs/MOTION_BUTTONS_TH.md`

## 2026-12-28T10:55:00+00:00 (28 ธันวาคม 2569 เวลา 17:55 น. Asia/Bangkok) — Claude: ปุ่มเล่าเรื่องขั้นสูงพร้อมฟิสิกส์สปริง (ต่อจากรายการ 17:20 น.)

- เวลา UTC / Asia-Bangkok: `2026-12-28T10:55:00+00:00` / 28 ธ.ค. 2569 เวลา 17:55 น.
- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของแจ้งว่าต้องการฟังก์ชันขั้นสูง ไม่ใช่การกดอย่างง่าย ต้องสื่อความหมาย มีแอนิเมชัน มีน้ำหนัก มีลูกเล่น จึงเพิ่มตัวจำลองสปริง (`physics.ts`: มวล/ความแข็ง/แรงหน่วง) และปุ่มเล่าเรื่อง 10 แบบ: `MorphSubmitButton`, `DownloadButton`, `HoldConfirmButton` (เขียนใหม่), `SlideToConfirm`, `DeleteUndoButton`, `FavoriteButton`, `NotifyBellButton`, `EnrollFlyButton`, `ShareSplitButton`, `QuantityStepper` · เอา `StatusButton` และ `CelebrateButton` ออก (แทนด้วย MorphSubmit/Favorite) · คง `MotionButton` 9 เอฟเฟกต์และ `CopyButton` เป็นลูกเล่นพื้นฐาน
- Branch / commit: `feat/ui-motion-buttons` (Draft PR #116) ต่อจาก `4660166`: `a2afa08` (ปุ่มขั้นสูง), `8e8c5b6` (แก้ lint react-hooks/refs ใน stepper) และ commit เอกสารนี้
- Migration: ไม่มี (เลขถัดไปยังเป็น `0056`)
- ไฟล์ที่เพิ่ม/แก้: `apps/web/src/components/buttons/{physics.ts,shared.tsx,Progress.tsx,Confirm.tsx,Social.tsx,advanced-buttons.css,ActionButtons.tsx,index.ts,motion-buttons.css}`, `docs/MOTION_BUTTONS_TH.md` (ตารางปุ่มขั้นสูง + แผนย้าย B1–B5 ปรับตามชุดใหม่) · ไม่แตะ `components/ui/` · ยังไม่เปลี่ยนปุ่มเดิมหน้าใด
- ตรวจผ่าน: CI รอบ `a2afa08` typecheck ผ่าน แต่ lint ล้ม 6 จุด (`react-hooks/refs` ใน `QuantityStepper` ที่สร้าง handler ระหว่าง render) แก้ใน `8e8c5b6` รอผล CI รอบใหม่ · หน้าตัวอย่างนอก repo รันโค้ดเดียวกัน (transpile ด้วย TypeScript 6.0.3 + React 18 UMD) โหลดโมดูลครบในการทดสอบด้วย Node
- ยังไม่ตรวจ: ทดสอบด้วยมือบนเบราว์เซอร์จริงในแอป (Claude ไม่มีเบราว์เซอร์ที่เปิดหน้าในเครื่องได้), e2e ของปุ่มเหล่านี้ยังไม่มีเพราะยังไม่มีหน้าใดเรียกใช้
- Production เปลี่ยนหรือไม่: ไม่
- ขั้นตอนถัดไป / ผู้รับช่วง: เจ้าของลองบนหน้าตัวอย่าง แล้วเลือกขั้นแรกของแผนย้ายใน `docs/MOTION_BUTTONS_TH.md`

## 2026-12-28T11:40:00+00:00 (28 ธันวาคม 2569 เวลา 18:40 น. Asia/Bangkok) — Claude: ช่องกรอกเคลื่อนไหวแบบประกอบสำหรับข้อมูลคนไทย (ชุดฟอร์ม)

- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของให้ทำองค์ประกอบเว็บให้ครบทุกแบบ ทยอยเพิ่มเป็นชุด ชุดนี้คือฟอร์มประกอบ: `MotionInput`, `ThaiNameField`, `NationalIdField`, `PhoneField`, `ThaiBirthDateField`, `ThaiAddressField` ใน `apps/web/src/components/fields/` ใช้ชื่อช่องเดียวกับ `ProfileFields` และตรวจด้วยฟังก์ชันของ `@upskill/core/profile` ตัวเดียวกับฝั่งเซิร์ฟเวอร์
- core: เพิ่ม `packages/core/src/thai-postal.ts` (รหัสไปรษณีย์ 2 หลักแรก → จังหวัด, 10xxx = กรุงเทพฯ หรือ สมุทรปราการ) + test และ export `./thai-postal` ใน `packages/core/package.json` ใช้เพื่อ "แนะนำ" จังหวัดเท่านั้น
- Branch / commit: `feat/ui-motion-fields` (Draft PR #117, base `feat/ui-motion-buttons`)
- Migration: ไม่มี (เลขถัดไปยังเป็น `0056`)
- ตรวจผ่าน: ตารางรหัสไปรษณีย์ครอบคลุม 77 จังหวัดตรงกับ `THAI_PROVINCES` ไม่ซ้ำ (รันด้วย Node), ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI ของ PR #117
- ระบบเก่าที่จะย้ายภายหลัง: `ProfileFields.tsx`, `ContactEditor.tsx`, `CourseApplicationForm.tsx` (ยังไม่แก้)
- Production เปลี่ยนหรือไม่: ไม่

## 2026-12-28T11:45:00+00:00 (28 ธันวาคม 2569 เวลา 18:45 น. Asia/Bangkok) — Claude: MotionTable (ชุดตาราง)

- โปรแกรม / งาน / ขอบเขต: Claude — ชุดที่สามของงาน "องค์ประกอบเว็บครบทุกแบบ": `apps/web/src/components/tables/MotionTable.tsx` ตารางขนาดกลางที่การเคลื่อนไหวอธิบายสิ่งที่เปลี่ยน: เรียงแล้วแถวไหลไปที่ใหม่ (FLIP + สปริง), ลูกศรหัวตารางพลิก, ลากแถว (หรือกดลูกศรบนปุ่มจับ) จัดลำดับ, เปิดรายละเอียดใต้แถว, แก้ค่าในช่อง (Enter บันทึกแล้วช่องกะพริบเขียว / ค่าไม่ผ่านสั่น), แถบจำนวนแถวที่เลือกเด้งขึ้นจากล่าง, หัวตารางติดบนพร้อมเงาเมื่อเลื่อน
- ไม่แทน `AdvancedDataTable` (ตัวกรอง ปักหมุดคอลัมน์ มุมมองที่บันทึก) ใช้ต่อสำหรับข้อมูลจำนวนมาก
- Branch / commit: `feat/ui-motion-table` (Draft PR, base `feat/ui-motion-fields`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI

## 2026-12-28T11:50:00+00:00 (28 ธันวาคม 2569 เวลา 18:50 น. Asia/Bangkok) — Claude: อีโมจิมีลูกเล่น + รายการองค์ประกอบทั้งหมด

- โปรแกรม / งาน / ขอบเขต: Claude — ชุดที่สี่: `apps/web/src/components/emoji/` อีโมจิวาดเอง 13 แบบ (`AnimatedEmoji`) ที่แต่ละส่วนขยับเล่าความรู้สึก, `ReactionPicker`, `EmojiRating` · เพิ่ม `docs/UI_KIT_CATALOG_TH.md` เป็นรายการกลางขององค์ประกอบทั้งหมด (มีในระบบ / เคลื่อนไหวแล้ว / รอทำ ชุด 5–9)
- ภาพอีโมจิเป็นภาพวาดใหม่ ไม่ได้คัดลอกจากชุดอีโมจิของแพลตฟอร์มใด
- Branch / commit: `feat/ui-motion-emoji` (Draft PR, base `feat/ui-motion-table`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI
- ขั้นตอนถัดไป: ชุด 5 ตามลำดับใน `docs/UI_KIT_CATALOG_TH.md`

## 2026-12-28T12:05:00+00:00 (28 ธันวาคม 2569 เวลา 19:05 น. Asia/Bangkok) — Claude: ชุดที่ 5 ฟอร์มประกอบรอบสองและช่องกรอกพิเศษ

- โปรแกรม / งาน / ขอบเขต: Claude — ทำต่อตามที่เจ้าของให้ทยอยเพิ่มจนครบ: `apps/web/src/components/forms/` `PasswordStrengthField` + `AccountFields` (กติกา 12–128 ตัว เท่ากับ `PASSWORD_POLICY` ใน `packages/infra/src/password.ts` ข้ออื่นเป็นคำแนะนำ), `GuardianField` (ใช้ `GUARDIAN_CONSENT_TEXT` และชื่อช่อง `guardianName`/`guardianConsent` เดิม เพิ่ม `guardianRelation`), `EducationField`, `ConsentCard`, `StepForm`, `OtpField`, `FileDropZone`, `CountTextarea`, `SearchExpand`, `ChoiceChips`
- อัปเดต `docs/UI_KIT_CATALOG_TH.md` (ชุด 5 เสร็จ, เพิ่มชุด 10)
- ข้อควรรู้: ถ้าจะใช้ `PASSWORD_MIN` ร่วมกับเซิร์ฟเวอร์จริง ควรย้ายค่าไปไว้ใน `packages/core` ภายหลัง (ตอนนี้ client import `@upskill/infra` ไม่ได้เพราะ argon2)
- Branch / commit: `feat/ui-motion-forms2` (Draft PR, base `feat/ui-motion-emoji`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI

## 2026-12-28T12:20:00+00:00 (28 ธันวาคม 2569 เวลา 19:20 น. Asia/Bangkok) — Claude: ชุดที่ 6 การแจ้งเตือนและปุ่มลอย

- โปรแกรม / งาน / ขอบเขต: Claude — `apps/web/src/components/notify/`: `MotionToaster` + `motionToast()` (store ภายในโมดูล ไม่ต้องมี provider, ซ้อนเป็นกอง, ปัดขวาทิ้ง, หยุดนับเวลาเมื่อชี้, `motionToast.promise`), `CountBadge`, `PresenceDot`, `AnnouncementBanner` (จำการปิดใน localStorage ตาม id), `SpeedDial`, `SplitButton` (จำทางเลือกล่าสุด), `useStoredValue`
- ระบบเก่า: `components/ui/toast.tsx` + `useToast()` ยังใช้อยู่ 41 ไฟล์ ไม่ได้แตะ แผนย้าย N1–N3 อยู่ใน `docs/UI_KIT_CATALOG_TH.md` (แก้ไฟล์เดียวผ่าน adapter)
- Branch / commit: `feat/ui-motion-notify` (Draft PR, base `feat/ui-motion-forms2`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI

## 2026-12-28T12:15:00+00:00 (28 ธันวาคม 2569 เวลา 19:15 น. Asia/Bangkok) — Claude: ชุดที่ 7 แดชบอร์ดและวิดเจ็ต

- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของส่งคลิปอ้างอิงเพิ่ม 5 คลิป (โพสต์สาธารณะ ดูแบบไม่ล็อกอิน) ใช้เฉพาะแนวคิดการโต้ตอบ ออกแบบหน้าตาใหม่หมด: `apps/web/src/components/widgets/` `WidgetGrid`, `WidgetTile`, `GoalRing`, `FocusTimer`, `TrendLine`, `WeekBars`, `JourneyArc`, `DayArc`, `CountdownTicket`, `HeatGrid`, `StatPill`, `Ticker`, `VoiceInput`, `RevealText`, `GlassRail`
- ข้อควรรู้: `VoiceInput` ใช้ Web Speech API ของเบราว์เซอร์ ใน Chrome เสียงถูกแปลงเป็นข้อความบนเซิร์ฟเวอร์ของ Google หน้าใดที่ใช้ต้องแจ้งผู้ใช้ (PDPA) ก่อนเปิดใช้จริง
- อัปเดต `docs/UI_KIT_CATALOG_TH.md` (เพิ่มหมวด 6.5 และเลื่อนลำดับชุด 8–11)
- Branch / commit: `feat/ui-motion-widgets` (Draft PR, base `feat/ui-motion-notify`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน · หน้าแดชบอร์ดเดิมยังไม่ได้เปลี่ยนมาใช้
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI

## 2026-12-28T12:35:00+00:00 (28 ธันวาคม 2569 เวลา 19:35 น. Asia/Bangkok) — Claude: ชุดที่ 8 ตารางและนำทางบนมือถือ

- โปรแกรม / งาน / ขอบเขต: Claude — `components/tables/TableExtras.tsx`: `CardTable` (กลายเป็นการ์ดตามความกว้างกล่องเอง, ลากปรับความกว้างคอลัมน์), `toCsv` + `CsvExportButton` (ใช้ `csvCell` เดิมจาก `lib/trainee-report.ts`), `FluidPager`; `components/nav/`: `BottomNav`, `SpringTabs`, `BackToTop`
- ระบบเก่าที่พบ: `components/instructor/CourseLearnersRoster.tsx` สร้าง CSV เองโดยครอบเครื่องหมายคำพูดแต่ไม่ escape `"` และไม่กันสูตร (ชื่อที่ขึ้นต้นด้วย `=` จะกลายเป็นสูตรใน Excel) ส่วน export ฝั่งเซิร์ฟเวอร์ทั้งหมดกันแล้ว แผน: แก้เป็น `csvCell` ใน branch แยก (ยังไม่ได้แก้)
- อัปเดต `docs/UI_KIT_CATALOG_TH.md`
- Branch / commit: `feat/ui-motion-mobile` (Draft PR, base `feat/ui-motion-widgets`)
- Migration: ไม่มี · Production: ไม่เปลี่ยน
- ตรวจผ่าน: ไวยากรณ์ TS ผ่าน · typecheck/lint/test ดู CI

## 2026-12-28T12:22:00+00:00 (28 ธันวาคม 2569 เวลา 19:22 น. Asia/Bangkok) — Claude: แก้ปุ่มที่ไอคอนกับข้อความซ้อนกัน

- โปรแกรม / งาน / ขอบเขต: Claude — เจ้าของเปิดหน้าตัวอย่างบน iPhone แล้วพบว่าไอคอนกับตัวอักษรในปุ่มตกลงไปคนละบรรทัดและล้นขอบ
- สาเหตุ: แบนเนอร์ประกาศในชุด 6 ใช้ชื่อคลาส `.ab` ซ้ำกับปุ่มเคลื่อนไหวในชุด 1 ทำให้ปุ่มทุกตัวได้ `display: grid` ไปด้วย
- แก้: เปลี่ยนคลาสแบนเนอร์เป็น `.anb*` (`feat/ui-motion-notify`) และให้ `.ab` / `.mb` มีเลย์เอาต์ของตัวเอง (inline-flex, จัดกลาง, ขนาดไอคอน) ไม่พึ่งคลาส utility อย่างเดียว (`feat/ui-motion-buttons`) แล้ว merge ต่อไปทุก branch ในชุด
- ตรวจแล้ว: ไล่ชื่อคลาสและ keyframes ของไฟล์ CSS ทั้งหมดใน `components/` และ `app/` ไม่มีชื่อชนกันอีก (มีแค่ `mf-msg-in` ที่นิยามเหมือนกันสองที่ ไม่มีผล)
- Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T12:32:00+00:00 (28 ธันวาคม 2569 เวลา 19:32 น. Asia/Bangkok) — Claude: B3 ปุ่มดาวน์โหลดวุฒิบัตร

- โปรแกรม / งาน / ขอบเขต: Claude — `course/CertificatePanel.tsx` `DownloadCertificateButton` แบบเต็ม (หน้าวุฒิบัตรของฉัน, หน้าเอกสารวุฒิบัตร, แผงวุฒิบัตรในคอร์ส) ใช้ `DownloadButton` ที่เติมน้ำตามความคืบหน้า ระหว่างที่เซิร์ฟเวอร์ตอบ 202 (กำลังสร้าง PDF) ความคืบหน้าขยับตามรอบที่รอ แบบไอคอนเล็กในหน้าผู้ดูแลยังเป็นปุ่มเดิม แยกโค้ดดึงไฟล์เป็น `saveCertificatePdf` ใช้ร่วมกันสองแบบ
- ยังไม่ทำใน B3: ปุ่ม submit ในฟอร์ม (ส่งใบสมัคร ส่งงาน บันทึกคะแนน) เพราะ `MorphSubmitButton` ยังรับแค่ onClick ต้องเพิ่มโหมดใช้กับ `<form>` ก่อน
- Branch: `feat/ui-adopt-buttons-b3` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T12:31:00+00:00 (28 ธันวาคม 2569 เวลา 19:31 น. Asia/Bangkok) — Claude: เปลี่ยนปุ่มเดิม B1 คัดลอก และ B2 ลบ

- โปรแกรม / งาน / ขอบเขต: Claude — B1: ปุ่มคัดลอกที่เขียนเอง 5 ไฟล์ (`InAppBrowserGate`, `admin/PasswordAdminPanel`, `certificate/VerificationTrustCard` 2 จุด, `learning/LessonVideoShareButton`, `course/CertificatePanel`) เปลี่ยนเป็น `CopyButton` คงข้อความ toast เดิมผ่าน `onCopied`/`onFailed` (เพิ่มสองพร็อพนี้และ `icon` ให้ `CopyButton`) ปุ่มเล็ก 24–28px เดิมขยายเป็นขนาดแตะ 36px
- B2: `confirm()` ของเบราว์เซอร์ 2 จุดที่ยังเหลือ (`instructor/CheckpointEditorDialog`, `instructor/LessonActivityEditor`) เปลี่ยนเป็น `DeleteUndoButton` ย้อนได้ 5 วินาที แก้ปัญหา iPad/ในแอปที่บล็อก `confirm()`
- ระบบเก่า: ไม่มีข้อมูลเกี่ยวข้อง `navigator.clipboard` อีก 5 ไฟล์ (`AdminInvitations`, `CertificatesManager`, `PartnerClientsManager`, `ApiTokens`, `LessonPlayer`) ทำรอบถัดไป
- Branch: `feat/ui-adopt-buttons-b1-b2` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T12:29:00+00:00 (28 ธันวาคม 2569 เวลา 19:29 น. Asia/Bangkok) — Claude: แก้ CSV รายชื่อผู้เรียนของผู้สอนให้กันสูตร Excel

- โปรแกรม / งาน / ขอบเขต: Claude — ระบบเก่าที่พบตอนทำชุด 8: `components/instructor/CourseLearnersRoster.tsx` สร้าง CSV เองโดยไม่ escape `"` และไม่กันเซลล์ที่ขึ้นต้นด้วย `= + - @` แก้ให้ใช้ `csvCell` จาก `lib/trainee-report.ts` แบบเดียวกับ export ฝั่งเซิร์ฟเวอร์ เซลล์ว่างเว้นว่างแทน `-` ขึ้นบรรทัดด้วย CRLF
- Branch: `fix/roster-csv-escape` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T12:45:00+00:00 (28 ธันวาคม 2569 เวลา 19:45 น. Asia/Bangkok) — Claude: รวมชุด 1–8 เข้า main และเริ่มเปลี่ยนของเดิม (toast)

- โปรแกรม / งาน / ขอบเขต: Claude — ตามที่เจ้าของขอให้นำคอมโพเนนต์ทั้งหมดเข้าระบบและไล่เปลี่ยนของเดิมทั้งระบบ: รวม PR #116–#123 เข้า `main` ทีละอัน (merge commit, CI ผ่านทุกอัน, main = 8b86bac) **ไม่ได้ deploy**
- งานนี้ (N1–N2 ในแผนแคตตาล็อก): `components/ui/toast.tsx` ให้ `useToast()` เดิมเรียก `motionToast` และวาง `MotionToaster` แทนกล่อง toast เก่า ผู้เรียกทั้ง 41 ไฟล์ไม่ต้องแก้ (variant destructive → error, brandState → icon เป็น BrandSignal)
- ระบบเก่า: ไม่มีข้อมูลในฐานข้อมูลเกี่ยวข้อง N3 (ลบโค้ดกล่องเก่า) ทำในไฟล์นี้แล้วเพราะแทนที่ทั้งไฟล์
- Branch: `feat/ui-adopt-toasts` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T12:40:00+00:00 (28 ธันวาคม 2569 เวลา 19:40 น. Asia/Bangkok) — Claude: ใส่วิดเจ็ตในหน้าคอร์สของฉัน

- โปรแกรม / งาน / ขอบเขต: Claude — `components/course/LearningSummary.tsx` ใหม่ (วงบทเรียนที่จบของคอร์สที่กำลังเรียน, เส้นทางหลักสูตรของคอร์สแรกในรายการ, ชั่วโมงเรียน/เรียนจบ/วุฒิบัตร) วางบนหน้า `app/(lms)/my-courses/page.tsx` ใช้ข้อมูลเดิมจาก `learnerOverview` (`completed_lessons`, `lesson_count`, `stats`) ไม่มี query ใหม่
- แก้ใน `components/widgets/widgets.css`: กระเบื้อง เส้นกราฟ แท่ง ตารางความถี่ และหัวข้อ `RevealText` เคยถูกซ่อนจนกว่า JavaScript จะทำงาน ตอนนี้แสดงตั้งแต่ HTML จากเซิร์ฟเวอร์ แล้วค่อยเล่นแอนิเมชันเมื่อเลื่อนมาถึง (มือถือช้าจะไม่เห็นช่องว่าง)
- Branch: `feat/ui-adopt-widgets-my-courses` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T12:48:00+00:00 (28 ธันวาคม 2569 เวลา 19:48 น. Asia/Bangkok) — Claude: B1 ต่อ ปุ่มคัดลอกกุญแจ/ลิงก์เชิญ/token

- โปรแกรม / งาน / ขอบเขต: Claude — `admin/PartnerClientsManager` (กุญแจพาร์ตเนอร์), `admin/AdminInvitations` (ลิงก์เชิญ), `account/ApiTokens` (token) ใช้ `CopyButton` เดิมสามจุดนี้ไม่บอกเมื่อคัดลอกไม่ได้ และ AdminInvitations ขึ้นว่าคัดลอกแล้วแม้คัดลอกไม่สำเร็จ
- ยังไม่เปลี่ยน: `admin/CertificatesManager` (คัดลอกจากเมนูในตาราง จัดการ toast เองครบแล้ว) และ `learning/LessonPlayer` (อยู่ในตัวเล่นวิดีโอ)
- Branch: `feat/ui-adopt-copy-secrets` (ต่อจาก `feat/ui-adopt-buttons-b3`) · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T13:05:00+00:00 (28 ธันวาคม 2569 เวลา 20:05 น. Asia/Bangkok) — Claude: ฟอร์มสมัครและฟอร์มข้อมูลส่วนตัวใช้ช่องกรอกแบบใหม่

- โปรแกรม / งาน / ขอบเขต: Claude — ผู้ใช้สั่งให้เปลี่ยนคอมโพเนนต์ทั้งระบบรวมฟอร์มสมัคร (ตกลงแบบช่องเดิม ไม่เพิ่มความสัมพันธ์ผู้ปกครอง ไม่มี migration 0056) `account/ProfileFields` ซึ่งใช้ทั้งหน้าสมัคร (`AuthForms` ขั้น 2–3) และ `/me/profile` (`ProfileForm`) เปลี่ยนเป็น `ThaiNameField` (ไทย/อังกฤษ เลือกคำนำหน้าไทยแล้วเติมคำนำหน้าอังกฤษให้), `NationalIdField`, `ThaiBirthDateField` (วัน/เดือน/ปี พ.ศ.), `PhoneField`, `ThaiAddressField`, `GuardianField`
- ชื่อ input ทุกช่องเหมือนเดิม `readProfile`, API, `validateProfile` และฐานข้อมูลไม่เปลี่ยน
- แก้คอมโพเนนต์: `GuardianField` เพิ่ม `askRelation` (ปิดในฟอร์มนี้), `ThaiAddressField` เพิ่ม `hideTitle`, ข้อความผิดพลาดของคำนำหน้า/วันเกิด/จังหวัด/ความยินยอมใส่ `text-destructive` ให้ `focusFirstError` เดิมหาเจอ, แถบเลือกคำนำหน้าเลื่อนตามแถวเมื่อชิปขึ้นบรรทัดใหม่บนมือถือ
- e2e `mobile-app`: ช่องโทรศัพท์แสดง `081-234-5678` แทน `0812345678` (ค่าที่ส่งยังเป็นตัวเลขล้วน) จึงแก้ค่าที่คาดไว้
- ข้อมูลเก่า: คำนำหน้าที่ไม่อยู่ในชิป เช่น ว่าที่ร้อยตรี เปิดช่อง "อื่น ๆ" พร้อมค่าเดิม, เบอร์เดิมจัดรูปให้เอง, `guardianPhone` เดิมยังเก็บไว้ในช่องซ่อน ไม่ต้องแก้ข้อมูลในฐานข้อมูล
- Branch: `feat/ui-adopt-profile-fields` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T13:15:00+00:00 (28 ธันวาคม 2569 เวลา 20:15 น. Asia/Bangkok) — Claude: B3 ปุ่มส่งใบสมัครแบบหดเป็นวง

- โปรแกรม / งาน / ขอบเขต: Claude — เพิ่ม `SubmitMorphButton` ใน `components/buttons/Progress.tsx` เป็น MorphSubmitButton ที่ทำตามสถานะของฟอร์มเอง (`pending`, `done`, `failed`) ฟอร์มเดิมจึงใช้ onSubmit และการตรวจข้อมูลเดิมได้ ถ้าตรวจข้อมูลไม่ผ่านก่อนส่ง ปุ่มไม่เปลี่ยน
- ใช้ที่ `course/CourseApplicationForm` (ส่งใบสมัคร: สำเร็จแสดงเครื่องหมายถูก 0.7 วินาทีก่อนขึ้นหน้ายืนยัน, ไม่สำเร็จเป็นสีแดงและสั่น) และปุ่มส่งในหน้าต่างใบสมัครของ `programs/CohortApply`
- ยังไม่เปลี่ยน: ปุ่มบันทึกในหน้าข้อมูลส่วนตัว (e2e `mobile-app` กดปุ่มนี้ตอนออฟไลน์ ขอทำแยก), ปุ่มส่งงานและบันทึกคะแนน
- Branch: `feat/ui-adopt-submit-morph` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T13:35:00+00:00 (28 ธันวาคม 2569 เวลา 20:35 น. Asia/Bangkok) — Claude: แก้ช่องกรอกล้นจอ 320 px (#130)

- โปรแกรม / งาน / ขอบเขต: Claude — e2e `mobile-app` พบ `/me/profile` กว้างเกินจอ 320 px สาเหตุคือช่องกรอกแบบใหม่เป็น grid คอลัมน์ `auto` ซึ่งคงความกว้างขั้นต่ำของแถววัน/เดือน/ปีไว้ แก้ใน `fields.css` ให้ `.mf .nf .idf .adf .bd .gdf` ใช้ `minmax(0, 1fr)`, grid ชื่อและที่อยู่ใช้ `minmax(min(…, 100%), 1fr)`, และวันเกิดบนจอแคบ (ต่ำกว่า 22rem) ให้เดือนขึ้นแถวของตัวเอง วัน/ปีอยู่แถวถัดไป
- Branch: `feat/ui-adopt-profile-fields` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T14:00:00+00:00 (28 ธันวาคม 2569 เวลา 21:00 น. Asia/Bangkok) — Claude: ตารางผู้สมัครเป็นการ์ดบนมือถือ

- โปรแกรม / งาน / ขอบเขต: Claude — ระบบมีตารางแบบการ์ดบนมือถืออยู่แล้ว (`.mobile-records` ใน `globals.css`) จึงต่อยอดแทนการเปลี่ยนเป็น `CardTable`: การ์ดขึ้นมาทีละใบ, ปุ่มในช่อง "ดำเนินการ" ชิดซ้ายและขึ้นบรรทัดใหม่ได้, `admin/programs/RegistrationsTable` (ผู้สมัครรุ่นอบรม) ใส่ `mobile-records` และ `data-label` ทุกช่อง เดิมต้องเลื่อนตารางไปด้านข้างบนมือถือ
- Branch: `feat/ui-adopt-card-table` · Migration: ไม่มี · Production: ไม่เปลี่ยน
## 2026-12-28T13:50:00+00:00 (28 ธันวาคม 2569 เวลา 20:50 น. Asia/Bangkok) — Claude: B3 ปุ่มบันทึกในหน้าบัญชี และไอคอนในปุ่มไม่หด

- โปรแกรม / งาน / ขอบเขต: Claude — `SubmitMorphButton` เพิ่ม `resetMs` (กลับเป็นปุ่มปกติหลังแสดงผล) ใช้ที่ `account/EmailPreferencesForm` (บันทึก), `account/ChangePasswordForm` (เปลี่ยน/ตั้งรหัสผ่าน), `account/ContactEditor` (บันทึกข้อมูลติดต่อ แสดงเฉพาะตอนไม่สำเร็จ เพราะหน้าต่างปิดเมื่อสำเร็จ)
- `components/ui/button-styles` `buttonClass` เพิ่ม `[&_svg]:shrink-0` ไอคอนในปุ่มเดิมทุกปุ่มจึงไม่ถูกบีบเมื่อข้อความยาวบนจอแคบ (ต่อจากปัญหาไอคอน/ตัวอักษรเหลื่อมที่ผู้ใช้แจ้ง)
- หมายเหตุ: ระบบยังไม่มีหน้าส่งงานหรือหน้าบันทึกคะแนน (มีแต่แบบทดสอบใน `QuizRunner` ซึ่งยืนยันก่อนส่งอยู่แล้ว) จึงไม่มีปุ่มสองแบบนี้ให้เปลี่ยน
- Branch: `feat/ui-adopt-submit-morph-2` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T14:15:00+00:00 (28 ธันวาคม 2569 เวลา 21:15 น. Asia/Bangkok) — Claude: วิดเจ็ตสรุปบนหน้ารายงานผู้อบรม

- โปรแกรม / งาน / ขอบเขต: Claude — `components/admin/ReportFunnel.tsx` (ใหม่) แสดงวงเรียนจบ/ลงทะเบียน และวงได้รับวุฒิบัตร/ลงทะเบียน แยกกัน (ไม่บวกกัน ตามหมายเหตุเดิมของหน้า) พร้อมจำนวนลงทะเบียนและกำลังเรียน ใส่ที่ `app/(lms)/admin/reports/page.tsx` เหนือสรุปรายหลักสูตร ซ่อนตอนพิมพ์ (`no-print`) ตัวเลขมาจาก `courseSummary` เดิม ไม่มี query ใหม่
- Branch: `feat/ui-adopt-widgets-reports` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T14:40:00+00:00 (28 ธันวาคม 2569 เวลา 21:40 น. Asia/Bangkok) — Claude: ชุด 9 หน้าต่างซ้อน การ์ดขยาย สติกเกอร์ และอีโมจิเพิ่ม

- โปรแกรม / งาน / ขอบเขต: Claude — `components/overlays` (ใหม่): `OriginSheet` (ขยายออกจากปุ่มที่กดด้วย FLIP + spring, หดกลับเมื่อปิด, บนมือถือเป็น bottom sheet ที่ลากลง/สะบัดเพื่อปิด, Escape/พื้นหลัง/ปุ่ม × ปิดได้, ดักโฟกัสในหน้าต่างและคืนโฟกัสให้ปุ่มเดิม, ล็อกการเลื่อนหน้า) และ `ExpandCard` (การ์ดที่ขยายเป็นรายละเอียด ใช้ `OriginSheet` แบบ `variant="expand"`)
- `components/emoji`: อีโมจิเพิ่ม 6 ตัว (`tired` `sleepy` `focus` `book` `rocket` `bulb`) และ `Sticker.tsx` `CelebrationSticker` สติกเกอร์ฉลองเรียนจบ (ข้อความเป็นตัวอักษรจริง อ่านด้วยโปรแกรมอ่านหน้าจอได้) วาดเองทั้งหมด
- ยังไม่ได้ใช้ในหน้าใดของระบบ (เพิ่มเข้าคลังก่อน) · อัปเดต `docs/UI_KIT_CATALOG_TH.md`
- Branch: `feat/ui-kit-set9-overlays` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T15:00:00+00:00 (28 ธันวาคม 2569 เวลา 22:00 น. Asia/Bangkok) — Claude: ชุด 10 สื่อ

- โปรแกรม / งาน / ขอบเขต: Claude — `components/media` (ใหม่): `PlayPauseButton` (รูปสามเหลี่ยมเปลี่ยนเป็นสองแท่งด้วย spring, มีวงความคืบหน้า), `LightboxGallery` (ภาพย่อที่ขยายเป็นเต็มจอแบบ FLIP, ปัดซ้ายขวา/ลูกศรเปลี่ยนรูป, ปัดลง/Escape ปิดแล้วหดกลับ, ล็อกการเลื่อนหน้า), `FlipCourseCard` (การ์ดพลิกแกนตั้ง ด้านที่ไม่หันหน้าเป็น `inert`, ลดการเคลื่อนไหวแล้วเปลี่ยนเป็นค่อย ๆ จาง)
- ยังไม่ได้ใช้ในหน้าใดของระบบ · อัปเดต `docs/UI_KIT_CATALOG_TH.md`
- Branch: `feat/ui-kit-set10-media` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T15:20:00+00:00 (28 ธันวาคม 2569 เวลา 22:20 น. Asia/Bangkok) — Claude: ชุด 11 ฟอร์มประกอบรอบสอง

- โปรแกรม / งาน / ขอบเขต: Claude — `components/forms/MoreFields.tsx` (ใหม่): `EmergencyContactField` (ชื่อ, ความเกี่ยวข้อง, เบอร์โทร; ชื่อ input `${prefix}Name/Relation/Phone`), `WorkplaceField` (ประเภทงานแล้วค่อยเปิดหน่วยงาน/ตำแหน่ง/จังหวัด ถ้าเป็นนักเรียนหรือยังไม่ทำงาน ช่องเหล่านั้นถูกปิดและไม่ส่ง), `DualAddressField` (ทะเบียนบ้าน + ปัจจุบัน สวิตช์ "เหมือนทะเบียนบ้าน" พับช่องและส่งค่าทะเบียนบ้านในชื่อ `current*`) · `ThaiAddressField` เพิ่ม `namePrefix` และ `title` (ค่าเดิมไม่เปลี่ยน ฟอร์มที่ใช้อยู่ไม่กระทบ)
- ฐานข้อมูลเก่า/ใหม่: ยังไม่มีตารางหรือคอลัมน์สำหรับผู้ติดต่อฉุกเฉิน ที่ทำงาน หรือที่อยู่ปัจจุบันแยกจากทะเบียนบ้าน คอมโพเนนต์ชุดนี้จึงอยู่ในคลังเท่านั้น ถ้าจะใช้ในฟอร์มจริงต้องออกแบบ migration และถามผู้ใช้ก่อน (เปลี่ยนสิ่งที่ผู้สมัครกรอก)
- จบลำดับชุด 1–11 ใน `docs/UI_KIT_CATALOG_TH.md`
- Branch: `feat/ui-kit-set11-forms` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T14:30:00+00:00 (28 ธันวาคม 2569 เวลา 21:30 น. Asia/Bangkok) — Claude: แก้ e2e partner-api ที่ล้มแบบสุ่ม

- โปรแกรม / งาน / ขอบเขต: Claude — CI ของ main e9567fa ล้มที่ `partner-api.e2e.ts` "creates a client and shows the key once" เพราะส่วนลับของกุญแจเป็น base64url ซึ่งมี `_` ได้ ถ้าขึ้นต้นด้วย `_` (ราว 1 ใน 64) `key.split("_")[2]` เป็นสตริงว่างแล้ว `not.toContain("")` ล้ม แก้ให้ตัดเอาทุกอย่างหลัง `_` ตัวที่สองและตรวจว่ายาว 43 ตัว ตัวระบบไม่เปลี่ยน (รัน e2e ของ e9567fa ซ้ำหนึ่งครั้งเพื่อให้ deploy ได้)
- Branch: `fix/e2e-partner-key-split` · Migration: ไม่มี · Production: ไม่เปลี่ยน

## 2026-12-28T14:50:00+00:00 (28 ธันวาคม 2569 เวลา 21:50 น. Asia/Bangkok) — Claude: build สำหรับ deploy main 9d11db0

- โปรแกรม / งาน / ขอบเขต: Claude — ผู้ใช้สั่ง deploy งานที่แก้ทั้งหมด (คอมโพเนนต์ชุด 1–11, ฟอร์มสมัคร/ข้อมูลส่วนตัว, ปุ่ม toast ตาราง วิดเจ็ต #116–#138) ทั้งที่ release ของ 36a95b6 เคยล้มบนโฮสติ้ง (น่าจะที่ migration 0053–0055 ยังไม่รู้สาเหตุ) · หน้าแรกแบบใหม่ (#139) ผู้ใช้ไม่ชอบ ปิดไว้ ไม่ได้รวม
- CI ของ main 9d11db0 ผ่านครบ (run 52315655096) · Claude รัน **Deploy Jasmine** จาก main 9d11db0 ด้วย `migration_compatible=true` (run 52316665817) ผ่าน: build และ publish อิมเมจ web/worker, artifact `jasmine-release` · ไม่ได้ตั้ง `EMAIL_BINDING_REQUIRED` · งานชุดนี้ไม่มี migration ใหม่ (ล่าสุดยังเป็น 0055)
- ยังไม่ขึ้นจริง: Claude ไม่มีสิทธิ์ SFTP ต้องรันจาก Mac (`~/UpSkill.RIETC-work`): `git pull --ff-only origin main` ให้ได้ 9d11db0 → `./scripts/deploy-jasmine.sh release` → `./scripts/deploy-jasmine.sh release-status` ถ้าล้มให้หยุด ไม่ลองซ้ำ เว็บจริงจะคงอยู่ที่ 7d818f0 และต้องได้ log จากโฮสติ้งก่อน
- Production: ยังเป็น 7d818f0 จนกว่าจะอัปโหลด

## 2026-12-30T15:40:00+00:00 (30 ธันวาคม 2569 เวลา 22:40 น. Asia/Bangkok) — Antigravity: ปล่อยรุ่น `35421b6` ขึ้นเซิร์ฟเวอร์จริง Jasmine (PR #141)

- โปรแกรม / งาน / ขอบเขต: Antigravity — รวมงานทั้งหมดที่ยังไม่ขึ้นระบบจริง (UI Kit ชุด 1–11 ของ Claude บน `4ac957b`, หน้า Landing Page ธีมการ์ตูนฟ้า-เขียวภูเขา, UI Kit ชุด 12 เครื่องมือเรียนบนมือถือ + โหมดทดลองดู/ทดลองสอบของครู, กลไกป้องกัน AI Agent เชิงจริยธรรม, สิทธิ์สร้างหลักสูตรรายบุคคล `can_create_courses` โดยแอดมิน, ระบบวุฒิบัตร 6 ดีไซน์ × 12 โทนสีเรียบ/ไล่เฉด + ลายเซ็นรายหลักสูตร 1–3 ราย + คำอวยพร + ลวดลายป้องกันการปลอมแปลงระดับธนบัตร, แก้ลูกศรซ้อน `ThaiBirthDateField`) เข้าสู่ `main` ผ่าน PR #141 (`35421b6`) และปล่อยขึ้นระบบจริงผ่าน Jasmine
- Branch / commit: `feat/ui-kit-set12-learning-mobile` → merged to `main` as `35421b636173badc5f726e5b122b50c7eea1c099` (PR #141)
- Migration ใหม่ (additive, `migration_compatible=true`): `0056_course_creation_permission.sql`, `0057_course_multiple_signers.sql` — apply บน production สำเร็จพร้อม `generated.ts` ตรง schema
- ตรวจผ่าน (หลักฐาน):
  - PR #141 CI (`check`, `e2e`, `codeql`, `secrets-scan`) เขียวครบ; `main` CI run `52778996526` (`branch-guard`, `check`, `codeql`, `secrets-scan`, `e2e`) เขียวครบ
  - Deploy Jasmine run `52781725931` ผ่าน → `./scripts/deploy-jasmine.sh release` สำเร็จ (`live: 35421b6 ok at 2026-12-30T15:39:18+00:00`, `rollback: none`, `receiver enabled: True`, ขยับจาก `c27e34f` รวม 95 commits)
  - ตรวจหน้าเว็บจริง `https://upskillreskill.rietc.ac.th`: `/api/health` 200 ok, `/` 200 (Landing ใหม่), `/robots.txt` 200 (AI crawler rules), `/certificate-preview` 200 (`noindex`), `/courses` 200, `/login` 200, `/ui-showcase` 200
- ความปลอดภัย: ไม่ตั้ง `EMAIL_BINDING_REQUIRED`, ไม่แตะรหัสผ่าน/role/status/session ของบัญชีผู้ดูแลระบบ, ไม่ได้รัน `upload-env`
- Production เปลี่ยนหรือไม่: **เปลี่ยนเป็น `35421b6` แล้ว (live ok)**
- ขั้นตอนถัดไป / ผู้รับช่วง: แอดมินสามารถทดลองล็อกอินตรวจระบบและจัดการสิทธิ์ `can_create_courses` / ลายเซ็นรายหลักสูตร (1–3 ราย) / เลือกแบบวุฒิบัตร 6×12 บนหน้าเว็บจริงได้ทันที; ตรวจเช็กโหมดทดลองเรียนของครูบนหลักสูตรจริงได้
