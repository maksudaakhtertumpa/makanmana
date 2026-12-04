-- T1 (O1/O5): menu items for the Add-a-dish flow. No seed data: never
-- invent a dish or a price (O5). Places without menu rows show
-- "No menu yet. Know what they serve?".
-- Existing halal evidence columns (status_source, status_note, checked_at,
-- cert_expiry) are reused (O1); only menu_items is new.

CREATE TABLE IF NOT EXISTS menu_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	place_id INTEGER NOT NULL REFERENCES places(id),
	name TEXT NOT NULL,
	price REAL,
	photo_url TEXT,
	is_popular INTEGER NOT NULL DEFAULT 0,
	status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'live', 'rejected')),
	created_by TEXT,
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_menu_place ON menu_items(place_id, status);
