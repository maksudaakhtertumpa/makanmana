-- Rate limiting buckets for API routes (per action + IP + window).

CREATE TABLE IF NOT EXISTS rate_limits (
	k TEXT PRIMARY KEY,
	count INTEGER NOT NULL,
	window_start INTEGER NOT NULL
);
