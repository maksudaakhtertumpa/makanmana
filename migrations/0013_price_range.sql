-- T6: price range columns shown on cards, recomputed from live menu items.
-- NULL until a dish with a price is approved; cards then hide the range.

ALTER TABLE places ADD COLUMN price_min REAL;
ALTER TABLE places ADD COLUMN price_max REAL;
