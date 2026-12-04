import { redirect } from "next/navigation";
import { getSessionUser, getDB } from "@/lib/server";
import { SavedClient } from "./saved-client";
import { distanceKm, AREA_CENTRE } from "@/lib/geo";
import type { PlaceCard } from "@/lib/places";

export const dynamic = "force-dynamic";

export const metadata = { title: "Saved · MakanMana" };

export default async function SavedPage() {
	const user = await getSessionUser();
	if (!user) redirect("/login?next=/saved");

	const db = await getDB();
	const rows = await db
		.prepare(
			`SELECT f.list_name, p.id, p.name, p.lat, p.lng, p.address, p.cuisine, p.price_level, p.dishes,
				p.opening_hours, p.halal_status, p.cert_photo_url, p.photo_url, p.avg_rating,
				p.review_count, p.status, p.created_by, p.status_source, p.status_note, p.checked_at,
				p.cert_expiry, p.price_min, p.price_max
			 FROM favourites f JOIN places p ON p.id = f.place_id
			 WHERE f.user_id = ? ORDER BY f.created_at DESC`
		)
		.bind(user.id)
		.all<PlaceCard & { list_name: string }>();

	const places = (rows.results ?? []).map((r) => ({
		...r,
		distance_km: distanceKm(AREA_CENTRE.lat, AREA_CENTRE.lng, r.lat, r.lng),
	}));

	return <SavedClient places={places} />;
}
