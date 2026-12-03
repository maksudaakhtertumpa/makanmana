import { NextResponse } from "next/server";
import { getSessionUser, getDB, getR2 } from "@/lib/server";
import { distanceKm, AREA_CENTRE } from "@/lib/geo";
import { allowedImage, mediaKey } from "@/lib/upload";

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

	// optional certificate photo -> R2 (validated like /api/upload; skipped when R2 is not bound)
	let certUrl: string | null = null;
	const photo = form.get("cert_photo");
	if (photo instanceof File && photo.size > 0) {
		const check = allowedImage(photo);
		if (!check.ok) {
			return NextResponse.json({ error: check.reason }, { status: 400 });
		}
		const r2 = await getR2();
		if (r2) {
			const key = mediaKey("certs", check.ext);
			await r2.put(key, photo.stream(), {
				httpMetadata: { contentType: photo.type },
			});
			certUrl = `/api/media/${key}`;
		}
	}

	// D3: JAKIM claims from normal users need admin approval with evidence.
	// Other statuses are submitted as chosen but still land in the pending queue.
	const jakimClaimed = form.get("jakim_claimed") === "1";
	const jakimLink = String(form.get("jakim_evidence_link") ?? "").trim().slice(0, 300);
	const effectiveStatus = jakimClaimed ? "jakim" : halal;
	const evidenceNote = jakimClaimed
		? [
				"JAKIM claim pending admin verification.",
				jakimLink ? `Portal link: ${jakimLink}` : null,
				certUrl ? "Certificate photo attached." : null,
			]
			.filter(Boolean)
			.join(" ")
		: null;

	const db = await getDB();
	const res = await db
		.prepare(
			`INSERT INTO places (name, lat, lng, address, cuisine, price_level, opening_hours,
				halal_status, cert_photo_url, status, created_by, status_note, status_source)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
		)
		.bind(
			name,
			lat,
			lng,
			String(form.get("address") ?? ""),
			cuisine,
			// D1: 0 = unknown; allow 0-3, never default to a made-up price
			Math.min(3, Math.max(0, parseInt(String(form.get("price_level") ?? "0"), 10) || 0)),
			String(form.get("opening_hours") ?? ""),
			halal,
			certUrl,
			user.id
		)
		.run();

	return NextResponse.json({ ok: true, id: res.meta.last_row_id });
}
