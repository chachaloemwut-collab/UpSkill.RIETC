-- 0054_email_binding.sql — additive; works with the app version that is running now
-- (the running version never reads the new table or columns and never issues 'admin_email_change').
--
-- email_binding_tokens: issued at login when the password was correct but the account has no verified email.
--   The token proves the password for 30 minutes and allows only binding an email: resend, replace a mistyped
--   address, or enter the emailed code. It never opens a session by itself and never resets a password.
-- email_verification_tokens.code_*: a 6-digit code sent next to the link, for mail apps that cannot open links.
--   Only the SHA-256 of "<token id>:<code>" is stored; the code expires after 15 minutes and 5 wrong tries.
-- password_reset_tokens.reset_method 'admin_email_change': the single link an admin sends to the new address
--   after changing the email of a member who lost access to the old one. Using it proves the new address.

CREATE TABLE email_binding_tokens (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  BYTEA NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_email_binding_tokens_user ON email_binding_tokens (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON email_binding_tokens TO upskill_app;
-- Default privileges give the read-only role SELECT on new tables; token hashes stay out of reach (as in 0002)
REVOKE SELECT ON email_binding_tokens FROM upskill_readonly;

ALTER TABLE email_verification_tokens ADD COLUMN code_hash BYTEA CHECK (code_hash IS NULL OR octet_length(code_hash) = 32);
ALTER TABLE email_verification_tokens ADD COLUMN code_expires_at TIMESTAMPTZ;
ALTER TABLE email_verification_tokens ADD COLUMN code_attempts INTEGER NOT NULL DEFAULT 0;

ALTER TABLE password_reset_tokens DROP CONSTRAINT password_reset_tokens_reset_method_check;
ALTER TABLE password_reset_tokens ADD CONSTRAINT password_reset_tokens_reset_method_check
  CHECK (reset_method IN ('email_link', 'google_reauth', 'admin_link', 'forced_change', 'admin_email_change'));
