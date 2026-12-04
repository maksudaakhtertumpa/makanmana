import { NextResponse } from "next/server";
import { getDB } from "@/lib/server";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// O2/O12: Nominatim search, Malaysia only, cached in D1, max 1 req/sec per IP.
// R2-5: areas only (suburb/neighbourhood/town/village), never roads or
// highways; English labels via accept-language.
const CACHE_TTL_SEC = 86400;
const AREA_TYPES = new Set(["suburb", "neighbourhood", "town", "village", "city", "municipality", "quarter", "borough"]);

export async function GET(req: Request) {
	const ip = clientIp(req);
	const rl = await checkRateLimit("geocode-min", ip, 60, 60);
	if (!rl.allowed) {
		return NextResponse.json({ error: "Too many searches." }, { status: 429 });
	}

	const url = new URL(req.url);
	const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
	if (!q) return NextResponse.json({ results: [] });

	const db = await getDB();
	const cacheKey = `nominatim:${q.toLowerCase()}`;
	const cached = await db
		.prepare(`SELECT payload FROM geocode_cache WHERE k = ? AND expires_at > ?`)
		.bind(cacheKey, Math.floor(Date.now() / 1000))
		.first<{ payload: string }>();
	if (cached) {
		return NextResponse.json({ results: JSON.parse(cached.payload) });
	}

	const nomUrl =
		"https://nominatim.openstreetmap.org/search?" +
		new URLSearchParams({
			q: `${q}, Malaysia`,
			format: "jsonv2",
			limit: "10",
			addressdetails: "1",
			countrycodes: "my",
			// only places around Seri Kembangan (lon1,lat1,lon2,lat2)
			viewbox: "101.62,3.10,101.82,2.95",
			bounded: "1",
			accept_language: "en",
		});
	const res = await fetch(nomUrl, {
		headers: {
			"User-Agent": "MakanMana/1.0 (hackathon; contact: <NOREPLY>@users.noreply.github.com)",
			"Accept-Language": "en",
		},
	}).catch(() => null);

	const all =
		res && res.ok
			? ((await res.json()) as {
					lat: string;
					lon: string;
					display_name: string;
					type?: string;
					category?: string;
					addresstype?: string;
				}[])
			: [];
	// keep areas only: no roads, highways, buildings or shops
	const results = all
		.filter((r) => {
			const t = (r.addresstype || r.type || "").toLowerCase();
			const cat = (r.category || "").toLowerCase();
			if (cat === "highway" || cat === "shop" || cat === "amenity" || cat === "building") return false;
			if (t.startsWith("road") || t.startsWith("motorway") || t.startsWith("trunk") || t.startsWith("primary") || t.startsWith("secondary")) return false;
			return AREA_TYPES.has(t) || AREA_TYPES.has(cat) || t === "" ;
		})
		.slice(0, 5)
		.map((r) => ({
			lat: parseFloat(r.lat),
			lng: parseFloat(r.lon),
			label: r.display_name.split(",")[0] || r.display_name,
			full: r.display_name,
		}));

	await db
		.prepare(`INSERT OR REPLACE INTO geocode_cache (k, payload, expires_at) VALUES (?, ?, ?)`)
		.bind(cacheKey, JSON.stringify(results), Math.floor(Date.now() / 1000) + CACHE_TTL_SEC)
		.run()
		.catch(() => {});

	return NextResponse.json({ results });
}
