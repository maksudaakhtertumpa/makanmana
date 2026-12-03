// Simple D1-backed rate limiting per IP. Buckets are keyed by action + IP +
// window start, so counts reset naturally when the window rolls over.

import { getDB } from "@/lib/server";

export type RateLimitResult = {
	allowed: boolean;
	remaining: number;
};

export async function checkRateLimit(
	action: string,
	ip: string,
	limit: number,
	windowSec: number
): Promise<RateLimitResult> {
	const db = await getDB();
	const now = Math.floor(Date.now() / 1000);
	const windowStart = Math.floor(now / windowSec) * windowSec;
	const key = `${action}:${ip}:${windowStart}`;

	// clean old rows opportunistically (keep table tiny)
	if (Math.random() < 0.05) {
		await db
			.prepare(`DELETE FROM rate_limits WHERE window_start < ?`)
			.bind(now - 86400)
			.run()
			.catch(() => {});
	}

	const row = await db
		.prepare(`SELECT count FROM rate_limits WHERE k = ?`)
		.bind(key)
		.first<{ count: number }>();

	const count = (row?.count ?? 0) + 1;
	if (count === 1) {
		await db
			.prepare(`INSERT INTO rate_limits (k, count, window_start) VALUES (?, 1, ?)`)
			.bind(key, windowStart)
			.run()
			.catch(() => {});
	} else {
		await db
			.prepare(`UPDATE rate_limits SET count = ? WHERE k = ?`)
			.bind(count, key)
			.run()
			.catch(() => {});
	}

	return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}

export function clientIp(req: Request): string {
	return (
		req.headers.get("cf-connecting-ip") ??
		req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
		"unknown"
	);
}
