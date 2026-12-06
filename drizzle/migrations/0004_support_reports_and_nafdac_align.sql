-- Additive migration aligning support_messages, product_reports, and NAFDAC registry tables.
BEGIN;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS nafdac_number text;

CREATE TABLE IF NOT EXISTS nafdac_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nrn text NOT NULL,
  nrn_normalized text NOT NULL,
  product_name text NOT NULL,
  active_ingredients text,
  manufacturer text NOT NULL,
  applicant text,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS nafdac_products_nrn_normalized_key ON nafdac_products (nrn_normalized);

CREATE TABLE IF NOT EXISTS support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  name text,
  email text NOT NULL,
  topic text NOT NULL,
  product_code text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_messages_created_idx ON support_messages (created_at DESC);

CREATE TABLE IF NOT EXISTS product_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  product_code text,
  issue_type text NOT NULL,
  description text NOT NULL,
  purchase_location text,
  purchase_date date,
  contact_name text,
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'new',
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_reports_code_idx ON product_reports (product_code);
CREATE INDEX IF NOT EXISTS product_reports_created_idx ON product_reports (created_at DESC);

COMMIT;
