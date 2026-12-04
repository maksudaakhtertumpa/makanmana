import { NextResponse } from "next/server";
import { listPlaces } from "@/lib/places";
import { distanceKm, AREA_CENTRE } from "@/lib/geo";

export const dynamic = "force-dynamic";

// R2-1: coverage check — the nearest live place and its area, so screens can
// tell far-away users why they see no results.
export async function GET(req: Request) {
	const url = new URL(req.url);
	const lat = Number(url.searchParams.get("lat"));
	const lng = Number(url.searchParams.get("lng"));
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		return NextResponse.json({ error: "lat and lng are required." }, { status: 400 });
	}

	// nearest live place, capped at a sane scan size
	const places = await listPlaces({ lat, lng, limit: 500 });
	const nearest = places[0]
		? { nearest_km: places[0].distance_km, area_name: "Seri Kembangan", area_lat: AREA_CENTRE.lat, area_lng: AREA_CENTRE.lng }
		: { nearest_km: distanceKm(lat, lng, AREA_CENTRE.lat, AREA_CENTRE.lng), area_name: "Seri Kembangan", area_lat: AREA_CENTRE.lat, area_lng: AREA_CENTRE.lng };
	return NextResponse.json(nearest);
}
