import { distanceKm, AREA_CENTRE } from "@/lib/geo";
import { getDB } from "@/lib/server";

export type Place = {
	id: number;
	name: string;
	lat: number;
	lng: number;
	address: string;
	cuisine: string;
	price_level: number;
	opening_hours: string;
	halal_status: string;
	cert_photo_url: string | null;
	photo_url: string | null;
	avg_rating: number;
	review_count: number;
	status: string;
	created_by: number | null;
	dishes: string | null;
	status_source: string | null;
	status_note: string | null;
	checked_at: string | null;
	cert_expiry: string | null;
	price_min: number | null;
	price_max: number | null;
};

export type PlaceCard = Place & { distance_km: number };

const SELECT = `id, name, lat, lng, address, cuisine, price_level, opening_hours,
	halal_status, cert_photo_url, photo_url, avg_rating, review_count, status, created_by, dishes,
	status_source, status_note, checked_at, cert_expiry, price_min, price_max`;

function withDistance(p: Place, from: { lat: number; lng: number }): PlaceCard {
	return { ...p, distance_km: distanceKm(from.lat, from.lng, p.lat, p.lng) };
}

export const DEFAULT_LOCATION = AREA_CENTRE;

/**
 * Browse/map listing: live places only. not_halal is hidden from browse and
 * map; it is only shown when searched by name and on the place page.
 */
export async function listPlaces(opts: {
	lat?: number;
	lng?: number;
	cuisine?: string;
	max_price?: number;
	open_now?: boolean;
	max_km?: number;
	halal_status?: string;
	limit?: number;
}): Promise<PlaceCard[]> {
	const db = await getDB();
	const from = { lat: opts.lat ?? AREA_CENTRE.lat, lng: opts.lng ?? AREA_CENTRE.lng };

	const conds = [`status = 'live'`, `halal_status != 'not_halal'`];
	const params: (string | number)[] = [];
	if (opts.cuisine) {
		conds.push("LOWER(cuisine) = ?");
		params.push(opts.cuisine.toLowerCase());
	}
	if (opts.max_price) {
		conds.push("price_level <= ?");
		params.push(opts.max_price);
	}
	if (opts.halal_status) {
		conds.push("halal_status = ?");
		params.push(opts.halal_status);
	}
	const rows = await db
		.prepare(`SELECT ${SELECT} FROM places WHERE ${conds.join(" AND ")}`)
		.bind(...params)
		.all<Place>();

	let places = (rows.results ?? []).map((p) => withDistance(p, from));
	if (opts.max_km) places = places.filter((p) => p.distance_km <= opts.max_km!);
	// open_now filtering happens in JS (parsed heuristic over opening_hours text)
	if (opts.open_now) {
		const { isOpenNow } = await import("@/lib/hours");
		places = places.filter((p) => isOpenNow(p.opening_hours));
	}
	places.sort((a, b) => a.distance_km - b.distance_km);
	return places.slice(0, opts.limit ?? 500);
}

/** Name search: includes not_halal so people can look a place up. */
export async function searchPlaces(
	q: string,
	from: { lat: number; lng: number } = AREA_CENTRE
): Promise<PlaceCard[]> {
	const db = await getDB();
	const rows = await db
		.prepare(
			`SELECT ${SELECT} FROM places WHERE status = 'live'
				AND (LOWER(name) LIKE ? OR LOWER(COALESCE(dishes, '')) LIKE ?)
				ORDER BY name LIMIT 20`
		)
		.bind(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`)
		.all<Place>();
	return (rows.results ?? []).map((p) => withDistance(p, from));
}

export async function getPlace(id: number): Promise<Place | null> {
	const db = await getDB();
	return db.prepare(`SELECT ${SELECT} FROM places WHERE id = ?`).bind(id).first<Place>();
}

export async function getCuisines(): Promise<string[]> {
	const db = await getDB();
	const rows = await db
		.prepare(
			`SELECT DISTINCT cuisine FROM places WHERE status = 'live' AND halal_status != 'not_halal' ORDER BY cuisine`
		)
		.all<{ cuisine: string }>();
	return (rows.results ?? []).map((r) => r.cuisine).filter(Boolean);
}
