-- Legacy accounts vs. the email binding rule (migration 0054) and the recovery changes (0055). READ ONLY: counts, never names, emails or ID numbers.
-- Run before deploying, again before turning EMAIL_BINDING_REQUIRED on, and after running fix.sql:
--   psql "$DATABASE_MIGRATION_URL" -f scripts/legacy-accounts/report.sql
-- Each row is one group from docs/EMAIL_BINDING_ROLLOUT_TH.md (section "กลุ่มบัญชีเดิม").

WITH people AS (
  SELECT u.* FROM users u WHERE u.deleted_at IS NULL AND u.status = 'active' AND NOT u.is_system_owner
)
SELECT 'G1 ยังไม่มีอีเมลที่ยืนยันแล้ว (จะถูกพาไปหน้าผูกอีเมล)' AS group_name, count(*)::int AS accounts
  FROM people WHERE email_verified_at IS NULL
UNION ALL
SELECT 'G2 ไม่มีที่อยู่อีเมลจริง (.invalid) ต้องใช้อีเมลอื่นหรือให้แอดมินเปลี่ยน', count(*)::int
  FROM people WHERE email LIKE '%.invalid'
UNION ALL
SELECT 'G3 ผ่านทะเบียนแล้วแต่อีเมลหลักยังไม่ยืนยัน (อีเมลเดิมถูกปลดแล้ว)', count(*)::int
  FROM people WHERE registrar_recovered_at IS NOT NULL AND email_verified_at IS NULL
UNION ALL
SELECT 'G4 อีเมลใน users ไม่มีแถวอีเมลหลักใน user_emails (fix.sql ข้อ 1)', count(*)::int
  FROM people p WHERE NOT EXISTS (SELECT 1 FROM user_emails e WHERE e.user_id = p.id AND e.is_primary)
UNION ALL
SELECT 'G5 อีเมลหลักใน user_emails ไม่ตรงกับ users (ต้องตรวจทีละบัญชี)', count(*)::int
  FROM people p JOIN user_emails e ON e.user_id = p.id AND e.is_primary WHERE e.email <> p.email
UNION ALL
SELECT 'G6 สถานะยืนยันไม่ตรงกันระหว่าง users กับ user_emails (fix.sql ข้อ 2 และ 3)', count(*)::int
  FROM people p JOIN user_emails e ON e.user_id = p.id AND e.is_primary AND e.email = p.email
  WHERE (e.verified_at IS NULL) <> (p.email_verified_at IS NULL) AND p.registrar_recovered_at IS NULL
UNION ALL
SELECT 'G7 ไม่มีข้อมูลผู้เรียน (ค้นด้วยเลขบัตรไม่ได้ และไม่มีเบอร์ให้โทรกลับ)', count(*)::int
  FROM people p WHERE NOT EXISTS (SELECT 1 FROM user_profiles pr WHERE pr.user_id = p.id)
UNION ALL
SELECT 'G8 กลุ่ม G1 ที่ยังมีเซสชันใช้งาน (จะถูกออกจากระบบเมื่อเปิดบังคับ)', count(DISTINCT s.user_id)::int
  FROM people p JOIN user_sessions s ON s.user_id = p.id
  WHERE p.email_verified_at IS NULL AND s.revoked_at IS NULL AND s.expires_at > now() AND s.idle_expires_at > now()
UNION ALL
SELECT 'G9 รอเปลี่ยนรหัสผ่านชั่วคราว', count(*)::int
  FROM people WHERE must_change_password
UNION ALL
SELECT 'G10 อีเมลสำรองที่ไม่ได้ยืนยันเกิน 30 วัน', count(*)::int
  FROM user_emails e JOIN people p ON p.id = e.user_id
  WHERE NOT e.is_primary AND e.verified_at IS NULL AND e.created_at < now() - interval '30 days'
UNION ALL
SELECT 'G11 เรื่องกู้บัญชีที่ยังเปิดอยู่', count(*)::int
  FROM recovery_cases WHERE status NOT IN ('resolved', 'declined', 'recovered', 'cancelled', 'expired')
UNION ALL
-- G12 (handbook section 14: counted only, nobody is asked to verify again): the admin pressed "verify email for the
-- member" and the account still relies on that address, so the owner never proved it
SELECT 'G12 อีเมลที่แอดมินเคยกดยืนยันแทนและบัญชียังใช้อยู่ (นับไว้ ไม่บังคับยืนยันใหม่)', count(DISTINCT p.id)::int
  FROM people p JOIN audit_logs a ON a.entity_id = p.id
  WHERE a.action = 'user.admin_updated' AND a.details->>'emailVerifiedManually' = 'true'
    AND p.email_verified_at IS NOT NULL AND p.email_verified_at <= a.created_at + interval '1 minute'
UNION ALL
-- 0055 (AU12): cases opened before the short tracking code keep the long code; they stay trackable as they are.
-- Read through to_jsonb so the report also runs on a database still at 0052-0054 (production before this release),
-- where every open case is such a case.
SELECT 'G14 เรื่องกู้บัญชีที่เปิดก่อนมีรหัสติดตาม 8 ตัว (ยังติดตามด้วยรหัสเดิมได้)', count(*)::int
  FROM recovery_cases r WHERE to_jsonb(r)->>'tracking_code_hash' IS NULL
    AND r.status NOT IN ('resolved', 'declined', 'recovered', 'cancelled', 'expired')
ORDER BY 1;
