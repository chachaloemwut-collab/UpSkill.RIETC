-- Bring legacy email data in line with the rule "users.email is the primary row of user_emails, and both say the
-- same thing about verification". Idempotent: running it twice changes nothing the second time.
-- It never marks an address verified that nobody verified, never touches registrar-recovered (retired) addresses,
-- never changes passwords, roles, statuses or sessions, and never touches the protected owner account.
--
-- Before: back up the database, run report.sql and keep its output. After: run report.sql again.
--   psql "$DATABASE_MIGRATION_URL" -v ON_ERROR_STOP=1 -f scripts/legacy-accounts/fix.sql
-- Accounts in report group G5 (primary row differs from users.email) are left alone: check them one by one.

BEGIN;

-- 1. Missing primary row (0021 skipped addresses that were already taken). Only when the address is free.
WITH added AS (
  INSERT INTO user_emails (user_id, email, is_primary, verified_at, created_at)
  SELECT u.id, u.email, true, u.email_verified_at, u.created_at
  FROM users u
  WHERE u.deleted_at IS NULL AND NOT u.is_system_owner AND u.email NOT LIKE '%.invalid'
    AND NOT EXISTS (SELECT 1 FROM user_emails e WHERE e.user_id = u.id AND e.is_primary)
    AND NOT EXISTS (SELECT 1 FROM user_emails e WHERE e.email = u.email)
  RETURNING 1
)
SELECT 'fix 1: added missing primary rows' AS step, count(*)::int AS rows FROM added;

-- 2. users says verified, the primary row (same address) does not: copy the verification time to the row.
WITH aligned AS (
  UPDATE user_emails e SET verified_at = u.email_verified_at
  FROM users u
  WHERE e.user_id = u.id AND e.is_primary AND e.email = u.email
    AND u.email_verified_at IS NOT NULL AND e.verified_at IS NULL
    AND u.registrar_recovered_at IS NULL AND NOT u.is_system_owner
  RETURNING 1
)
SELECT 'fix 2: primary rows marked verified from users' AS step, count(*)::int AS rows FROM aligned;

-- 3. The primary row (same address) was verified, users was not updated (older code paths): copy it to users.
--    Registrar-recovered accounts are excluded: their old address was retired on purpose.
WITH aligned AS (
  UPDATE users u SET email_verified_at = e.verified_at
  FROM user_emails e
  WHERE e.user_id = u.id AND e.is_primary AND e.email = u.email
    AND e.verified_at IS NOT NULL AND u.email_verified_at IS NULL
    AND u.registrar_recovered_at IS NULL AND NOT u.is_system_owner AND u.deleted_at IS NULL
  RETURNING 1
)
SELECT 'fix 3: users marked verified from the primary row' AS step, count(*)::int AS rows FROM aligned;

-- 4. Verification links and codes that can no longer work: unused tokens for an address the account no longer has.
WITH retired AS (
  UPDATE email_verification_tokens t SET used_at = now()
  WHERE t.used_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM user_emails e WHERE e.user_id = t.user_id AND e.email = t.email)
  RETURNING 1
)
SELECT 'fix 4: retired verification tokens for removed addresses' AS step, count(*)::int AS rows FROM retired;

COMMIT;
