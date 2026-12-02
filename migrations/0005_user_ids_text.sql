-- Better Auth user ids are TEXT (nanoid-style), so the app tables that
-- reference users must store TEXT ids. SQLite cannot ALTER a column type,
-- so recreate the three tables.

CREATE TABLE IF NOT EXISTS "reviews_new" (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	place_id INTEGER NOT NULL REFERENCES places(id),
	user_id TEXT NOT NULL,
	rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
	text TEXT NOT NULL DEFAULT '',
	photo_url TEXT,
	hidden INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL DEFAULT (datetime('now')),
	UNIQUE (place_id, user_id)
);
INSERT INTO "reviews_new" (id, place_id, user_id, rating, text, photo_url, hidden, created_at)
	SELECT id, place_id, CAST(user_id AS TEXT), rating, text, photo_url, hidden, created_at FROM reviews;
DROP TABLE reviews;
ALTER TABLE "reviews_new" RENAME TO reviews;
CREATE INDEX IF NOT EXISTS idx_reviews_place ON reviews(place_id);

CREATE TABLE IF NOT EXISTS "reports_new" (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	place_id INTEGER NOT NULL REFERENCES places(id),
	user_id TEXT NOT NULL,
	reason TEXT NOT NULL CHECK (reason IN ('halal_status', 'closed', 'location_hours', 'price_menu', 'other')),
	note TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO "reports_new" (id, place_id, user_id, reason, note, status, created_at)
	SELECT id, place_id, CAST(user_id AS TEXT), reason, note, status, created_at FROM reports;
DROP TABLE reports;
ALTER TABLE "reports_new" RENAME TO reports;
CREATE INDEX IF NOT EXISTS idx_reports_place ON reports(place_id, reason, status);

CREATE TABLE IF NOT EXISTS "favourites_new" (
	user_id TEXT NOT NULL,
	place_id INTEGER NOT NULL REFERENCES places(id),
	list_name TEXT NOT NULL DEFAULT 'Saved',
	created_at TEXT NOT NULL DEFAULT (datetime('now')),
	PRIMARY KEY (user_id, place_id, list_name)
);
INSERT INTO "favourites_new" (user_id, place_id, list_name, created_at)
	SELECT CAST(user_id AS TEXT), place_id, list_name, created_at FROM favourites;
DROP TABLE favourites;
ALTER TABLE "favourites_new" RENAME TO favourites;

-- created_by on places also references a user id
CREATE TABLE IF NOT EXISTS "places_new" (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	lat REAL NOT NULL,
	lng REAL NOT NULL,
	address TEXT NOT NULL DEFAULT '',
	cuisine TEXT NOT NULL DEFAULT '',
	price_level INTEGER NOT NULL DEFAULT 2 CHECK (price_level BETWEEN 1 AND 3),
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
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO "places_new" (id, name, lat, lng, address, cuisine, price_level, opening_hours,
		halal_status, cert_photo_url, photo_url, avg_rating, review_count, status, created_by, verified_at, created_at)
	SELECT id, name, lat, lng, address, cuisine, price_level, opening_hours,
		halal_status, cert_photo_url, photo_url, avg_rating, review_count, status,
		CAST(created_by AS TEXT), verified_at, created_at FROM places;
DROP TABLE places;
ALTER TABLE "places_new" RENAME TO places;
CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
CREATE INDEX IF NOT EXISTS idx_places_halal ON places(halal_status);
