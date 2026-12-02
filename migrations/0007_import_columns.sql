-- Columns for hand-checked data imports (data/places.csv):
-- status_note (e.g. "OSM tag: halal"), status_source, checked_at, cert_expiry,
-- and dishes (popular dish names used by search).

ALTER TABLE places ADD COLUMN status_note TEXT;
ALTER TABLE places ADD COLUMN status_source TEXT;
ALTER TABLE places ADD COLUMN checked_at TEXT;
ALTER TABLE places ADD COLUMN cert_expiry TEXT;
ALTER TABLE places ADD COLUMN dishes TEXT;
