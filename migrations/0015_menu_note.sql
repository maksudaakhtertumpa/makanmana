-- Note column for menu items: provenance text shown in small grey text
-- (e.g. "Price from foodpanda, may differ in shop").
ALTER TABLE menu_items ADD COLUMN note TEXT;
