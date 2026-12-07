CREATE TABLE IF NOT EXISTS platform_operators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  granted_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS platform_operators_email_lower_key
  ON platform_operators (lower(email));

ALTER TABLE platform_operators ENABLE ROW LEVEL SECURITY;
