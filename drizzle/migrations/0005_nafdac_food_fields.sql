-- Additive migration adding NAFDAC Food/Product table columns and category indexes.
BEGIN;

ALTER TABLE nafdac_products
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS presentation text,
  ADD COLUMN IF NOT EXISTS pack_size text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS issue_date text,
  ADD COLUMN IF NOT EXISTS expiry_date text;

CREATE INDEX IF NOT EXISTS nafdac_products_category_sub_idx
  ON nafdac_products (category, subcategory);

COMMIT;
