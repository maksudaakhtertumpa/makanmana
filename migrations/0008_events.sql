-- Events: one row per user action for the Admin activity totals.
-- type: search | ask | place_view | save

CREATE TABLE IF NOT EXISTS events (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	type TEXT NOT NULL CHECK (type IN ('search', 'ask', 'place_view', 'save')),
	user_id TEXT,
	query TEXT,
	place_id INTEGER,
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
