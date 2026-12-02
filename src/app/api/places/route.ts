import { NextResponse } from "next/server";
import { getSessionUser, getDB, getR2 } from "@/lib/server";
import { distanceKm, AREA_CENTRE } from "@/lib/geo";

export const dynamic = "force-dynamic";

const HALAL_STATUSES = ["jakim", "muslim_owned", "pork_free", "unverified", "not_halal"];

export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const form = await req.formData();
	const name = String(form.get("name") ?? "").trim();
	const cuisine = String(form.get("cuisine") ?? "").trim();
	if (!name || !cuisine) {
		return NextResponse.json({ error: "Name and cuisine are required." }, { status: 400 });
	}

	const lat = parseFloat(String(form.get("lat") ?? ""));
	const lng = parseFloat(String(form.get("lng") ?? ""));
	if (Number.isNaN(lat) || Number.isNaN(lng)) {
		return NextResponse.json({ error: "Pick the location on the map." }, { status: 400 });
	}
	// keep places near Seri Kembangan sane
	if (distanceKm(AREA_CENTRE.lat, AREA_CENTRE.lng, lat, lng) > 10) {
		return NextResponse.json(
			{ error: "That pin is too far from Seri Kembangan." },
			{ status: 400 }
		);
	}

	const halal = String(form.get("halal_status") ?? "unverified");
	if (!HALAL_STATUSES.includes(halal)) {
		return NextResponse.json({ error: "Unknown halal status." }, { status: 400 });
	}

	// optional certificate photo -> R2 (skipped when R2 is not bound)
	let certUrl: string | null = null;
	const photo = form.get("cert_photo");
	if (photo instanceof File && photo.size > 0) {
		const r2 = await getR2();
		if (r2) {
			const ext = photo.type.split("/")[1] ?? "jpg";
			const key = `certs/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
			await r2.put(key, photo.stream(), { httpMetadata: { contentType: photo.type } });
			certUrl = `/api/media/${key}`;
		}
	}

	const db = await getDB();
	const res = await db
		.prepare(
			`INSERT INTO places (name, lat, lng, address, cuisine, price_level, opening_hours,
				halal_status, cert_photo_url, status, created_by)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
		)
		.bind(
			name,
			lat,
			lng,
			String(form.get("address") ?? ""),
			cuisine,
			Math.min(3, Math.max(1, parseInt(String(form.get("price_level") ?? "2"), 10) || 2)),
			String(form.get("opening_hours") ?? ""),
			halal,
			certUrl,
			user.id
		)
		.run();

	return NextResponse.json({ ok: true, id: res.meta.last_row_id });
}
