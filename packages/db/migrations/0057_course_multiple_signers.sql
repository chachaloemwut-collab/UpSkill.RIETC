-- 0057_course_multiple_signers.sql — additive; works with the app version that is running now
--
-- Supports uploading multiple signatures per course (up to 3 co-signers per course),
-- each with its own name, title, and content-addressed signature image key.
-- Legacy single-signer columns (credential_signer_name, credential_signer_title,
-- credential_signature_key, signature_key_snapshot) remain populated for slot 1 so
-- existing code and previously issued certificates continue working seamlessly.

ALTER TABLE courses
  ADD COLUMN IF NOT EXISTS credential_signers JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE certificates
  ADD COLUMN IF NOT EXISTS signers_snapshot JSONB;
