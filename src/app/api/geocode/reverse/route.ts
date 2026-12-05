import { NextResponse } from "next/server";
import { getDB } from "@/lib/server";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Reverse geocode for "Use my location" labels (cached like search).
export async function GET(req: Request) {
	const ip = clientIp(req);
	const rl = await checkRateLimit("geocode-min", ip, 60, 60);
	if (!rl.allowed) {
		return NextResponse.json({ error: "Too many requests." }, { status: 429 });
	}

	const url = new URL(req.url);
	const latRaw = url.searchParams.get("lat");
	const lngRaw = url.searchParams.get("lng");
	if (!latRaw || !lngRaw) return NextResponse.json({ label: null });
	// Privacy: round to 3 decimals (~100 m) before use and before the cache
	// key — exact user coordinates are never sent to Nominatim or stored.
	const lat = Number(latRaw).toFixed(3);
	const lng = Number(lngRaw).toFixed(3);
	if (lat === "NaN" || lng === "NaN") return NextResponse.json({ label: null });

	const db = await getDB();
	const cacheKey = `reverse:${lat},${lng}`;
	const cached = await db
		.prepare(`SELECT payload FROM geocode_cache WHERE k = ? AND expires_at > ?`)
		.bind(cacheKey, Math.floor(Date.now() / 1000))
		.first<{ payload: string }>();
	if (cached) {
		return NextResponse.json(JSON.parse(cached.payload));
	}

	const res = await fetch(
		`https://nominatim.openstreetmap.org/reverse?${new URLSearchParams({
			lat,
			lon: lng,
			format: "json",
			accept_language: "en",
		})}`,
		{
			headers: {
				"User-Agent": "MakanMana/1.0 (+https://makanmana.makanmana-dev.workers.dev)",
				"Accept-Language": "en",
			},
		}
	).catch(() => null);

	let label: string | null = null;
	if (res && res.ok) {
		const d = (await res.json()) as { name?: string; display_name?: string };
		label = d.name || d.display_name?.split(",")[0] || null;
	}
	const payload = JSON.stringify({ label });
	await db
		.prepare(`INSERT OR REPLACE INTO geocode_cache (k, payload, expires_at) VALUES (?, ?, ?)`)
		.bind(cacheKey, payload, Math.floor(Date.now() / 1000) + 86400)
		.run()
		.catch(() => {});
	return NextResponse.json({ label });
}
