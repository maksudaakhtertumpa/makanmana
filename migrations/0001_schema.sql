-- MakanMana schema v1
-- Area: Seri Kembangan, Selangor (centre 3.03333, 101.71667, radius 3 km)

CREATE TABLE IF NOT EXISTS places (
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
	created_by INTEGER,
	verified_at TEXT,
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
CREATE INDEX IF NOT EXISTS idx_places_halal ON places(halal_status);

CREATE TABLE IF NOT EXISTS reviews (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	place_id INTEGER NOT NULL REFERENCES places(id),
	user_id INTEGER NOT NULL,
	rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
	text TEXT NOT NULL DEFAULT '',
	photo_url TEXT,
	hidden INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL DEFAULT (datetime('now')),
	UNIQUE (place_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_place ON reviews(place_id);

CREATE TABLE IF NOT EXISTS reports (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	place_id INTEGER NOT NULL REFERENCES places(id),
	user_id INTEGER NOT NULL,
	reason TEXT NOT NULL CHECK (reason IN ('halal_status', 'closed', 'location_hours', 'price_menu', 'other')),
	note TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_place ON reports(place_id, reason, status);

CREATE TABLE IF NOT EXISTS favourites (
	user_id INTEGER NOT NULL,
	place_id INTEGER NOT NULL REFERENCES places(id),
	list_name TEXT NOT NULL DEFAULT 'Saved',
	created_at TEXT NOT NULL DEFAULT (datetime('now')),
	PRIMARY KEY (user_id, place_id, list_name)
);
