-- 0055_recovery_and_email_controls.sql — additive; works with the app version that is running now
-- (the running version never reads the new columns or table, and every new column is nullable).
--
-- AU12 recovery_cases: the help form now keeps what staff need to find the account, encrypted like
--   user_profiles: the full name (AES-256-GCM), the national ID (keyed digest to match a profile, ciphertext
--   and last 4 digits) and a short tracking code (8 characters, keyed digest only) that a learner can read out
--   on the phone. Cases opened before this migration keep the long code (tracking_hash) and stay trackable.
--   The worker erases these columns together with `contact` when the retention period ends.
-- AU15 email_change_requests: when the setting system_settings 'email_change_approval' asks for a second admin
--   (off by default), an admin's email change waits here until another admin approves it. Nothing changes on
--   the account and no link is sent before the approval.

ALTER TABLE recovery_cases ADD COLUMN full_name_encrypted TEXT;
ALTER TABLE recovery_cases ADD COLUMN national_id_encrypted TEXT;
ALTER TABLE recovery_cases ADD COLUMN national_id_hmac BYTEA CHECK (national_id_hmac IS NULL OR octet_length(national_id_hmac) = 32);
ALTER TABLE recovery_cases ADD COLUMN national_id_last4 TEXT CHECK (national_id_last4 IS NULL OR national_id_last4 ~ '^[0-9]{4}$');
ALTER TABLE recovery_cases ADD COLUMN tracking_code_hash BYTEA UNIQUE CHECK (tracking_code_hash IS NULL OR octet_length(tracking_code_hash) = 32);
CREATE INDEX idx_recovery_cases_national_id ON recovery_cases (national_id_hmac) WHERE national_id_hmac IS NOT NULL;
-- The read-only role keeps seeing the case queue (0002 default privileges) but not the new personal data
REVOKE SELECT ON recovery_cases FROM upskill_readonly;
GRANT SELECT (id, category, status, assignee_id, created_at, updated_at, target_user_id, proof_method, reviewed_by,
  approved_by, issued_until, related_user_id) ON recovery_cases TO upskill_readonly;

CREATE TABLE email_change_requests (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  new_email     CITEXT NOT NULL CHECK (length(new_email) BETWEEN 3 AND 254),
  proof_method  TEXT NOT NULL CHECK (proof_method IN ('in_person_id_card', 'video_call_id_card', 'callback_profile_phone', 'callback_guardian_phone')),
  requested_by  UUID NOT NULL REFERENCES users(id),
  decided_by    UUID REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'expired')),
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at    TIMESTAMPTZ,
  CHECK (decided_by IS NULL OR decided_by <> requested_by),
  CHECK (requested_by <> user_id)
);
-- One waiting request per account
CREATE UNIQUE INDEX email_change_requests_one_pending ON email_change_requests (user_id) WHERE status = 'pending';
CREATE INDEX idx_email_change_requests_queue ON email_change_requests (status, created_at);
GRANT SELECT, INSERT, UPDATE ON email_change_requests TO upskill_app;
-- Default privileges give the read-only role SELECT on new tables; the new address stays out of reach
REVOKE SELECT ON email_change_requests FROM upskill_readonly;
