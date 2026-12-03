-- Allow price_level = 0 meaning "unknown" (never invent a default price).
-- SQLite cannot drop a CHECK, so recreate the table.

CREATE TABLE IF NOT EXISTS "places_new" (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	lat REAL NOT NULL,
	lng REAL NOT NULL,
	address TEXT NOT NULL DEFAULT '',
	cuisine TEXT NOT NULL DEFAULT '',
	price_level INTEGER NOT NULL DEFAULT 0 CHECK (price_level BETWEEN 0 AND 3),
	opening_hours TEXT NOT NULL DEFAULT '',
	halal_status TEXT NOT NULL DEFAULT 'unverified'
		CHECK (halal_status IN ('jakim', 'muslim_owned', 'pork_free', 'unverified', 'not_halal')),
	cert_photo_url TEXT,
	photo_url TEXT,
	avg_rating REAL NOT NULL DEFAULT 0,
	review_count INTEGER NOT NULL DEFAULT 0,
	status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('pending', 'live', 'hidden')),
	created_by TEXT,
	verified_at TEXT,
	created_at TEXT NOT NULL DEFAULT (datetime('now')),
	is_demo INTEGER NOT NULL DEFAULT 0,
	status_note TEXT,
	status_source TEXT,
	checked_at TEXT,
	cert_expiry TEXT,
	dishes TEXT
);
INSERT INTO "places_new" (id, name, lat, lng, address, cuisine, price_level, opening_hours,
		halal_status, cert_photo_url, photo_url, avg_rating, review_count, status, created_by,
		verified_at, created_at, is_demo, status_note, status_source, checked_at, cert_expiry, dishes)
	SELECT id, name, lat, lng, address, cuisine, price_level, opening_hours,
		halal_status, cert_photo_url, photo_url, avg_rating, review_count, status, created_by,
		verified_at, created_at, is_demo, status_note, status_source, checked_at, cert_expiry, dishes
	FROM places;
DROP TABLE places;
ALTER TABLE "places_new" RENAME TO places;
CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
CREATE INDEX IF NOT EXISTS idx_places_halal ON places(halal_status);

-- existing rows imported with the default price 2 are now unknown
UPDATE places SET price_level = 0 WHERE price_level = 2 AND dishes IS NULL AND status_source = '' AND checked_at = '';
