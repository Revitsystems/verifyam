-- Phase 2, step 1: additive migration only.
-- Existing plaintext values remain intact until the credential migration script
-- has securely hashed/encrypted them and verified that printed labels still work.

ALTER TABLE products
  ALTER COLUMN verification_code DROP NOT NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS verification_code_hash text,
  ADD COLUMN IF NOT EXISTS verification_code_encrypted text,
  ADD COLUMN IF NOT EXISTS verification_code_key_version integer;

CREATE UNIQUE INDEX IF NOT EXISTS products_verification_code_hash_key
  ON products (verification_code_hash)
  WHERE verification_code_hash IS NOT NULL;

ALTER TABLE verification_logs
  ALTER COLUMN verification_code DROP NOT NULL;

ALTER TABLE verification_logs
  ADD COLUMN IF NOT EXISTS verification_code_hash text;

CREATE INDEX IF NOT EXISTS verification_logs_code_hash_idx
  ON verification_logs (verification_code_hash)
  WHERE verification_code_hash IS NOT NULL;
