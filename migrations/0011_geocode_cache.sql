-- Geocode cache for the area picker (Nominatim, keyed by query).

CREATE TABLE IF NOT EXISTS geocode_cache (
	k TEXT PRIMARY KEY,
	payload TEXT NOT NULL,
	expires_at INTEGER NOT NULL
);
