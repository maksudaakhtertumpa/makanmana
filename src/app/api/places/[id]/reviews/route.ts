import { NextResponse } from "next/server";
import { getSessionUser, getDB, getR2 } from "@/lib/server";
import { allowedImage, mediaKey } from "@/lib/upload";

export const dynamic = "force-dynamic";

// Post or edit a review (one per user per place), update place aggregate.

export async function POST(
	req: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) {
		return NextResponse.json({ error: "Unknown place." }, { status: 400 });
	}

	const form = await req.formData();
	const rating = parseInt(String(form.get("rating") ?? ""), 10);
	if (!(rating >= 1 && rating <= 5)) {
		return NextResponse.json({ error: "Pick 1 to 5 stars." }, { status: 400 });
	}
	const text = String(form.get("text") ?? "").slice(0, 500);

	// optional food photo -> R2 (validated like /api/upload)
	let photoUrl: string | null = null;
	const photo = form.get("photo");
	if (photo instanceof File && photo.size > 0) {
		const check = allowedImage(photo);
		if (!check.ok) {
			return NextResponse.json({ error: check.reason }, { status: 400 });
		}
		const r2 = await getR2();
		if (r2) {
			const key = mediaKey("reviews", check.ext);
			await r2.put(key, photo.stream(), {
				httpMetadata: { contentType: photo.type },
			});
			photoUrl = `/api/media/${key}`;
		}
	}

	const db = await getDB();
	const exists = await db
		.prepare(`SELECT id FROM reviews WHERE place_id = ? AND user_id = ?`)
		.bind(placeId, user.id)
		.first<{ id: number }>();

	if (exists) {
		await db
			.prepare(`UPDATE reviews SET rating = ?, text = ?, photo_url = ? WHERE id = ?`)
			.bind(rating, text, photoUrl, exists.id)
			.run();
	} else {
		await db
			.prepare(
				`INSERT INTO reviews (place_id, user_id, rating, text, photo_url) VALUES (?, ?, ?, ?, ?)`
			)
			.bind(placeId, user.id, rating, text, photoUrl)
			.run();
	}

	// recompute aggregate
	await db
		.prepare(
			`UPDATE places SET
				avg_rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE place_id = ? AND hidden = 0),
				review_count = (SELECT COUNT(*) FROM reviews WHERE place_id = ? AND hidden = 0)
			 WHERE id = ?`
		)
		.bind(placeId, placeId, placeId)
		.run();

	return NextResponse.json({ ok: true });
}

// Delete the caller's own review for this place, then recalc the aggregate.
export async function DELETE(
	_req: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) {
		return NextResponse.json({ error: "Unknown place." }, { status: 400 });
	}

	const db = await getDB();
	const res = await db
		.prepare(`DELETE FROM reviews WHERE place_id = ? AND user_id = ?`)
		.bind(placeId, user.id)
		.run();
	if (!res.meta.changes) {
		return NextResponse.json({ error: "No review to delete." }, { status: 404 });
	}
	await db
		.prepare(
			`UPDATE places SET
				avg_rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE place_id = ? AND hidden = 0),
				review_count = (SELECT COUNT(*) FROM reviews WHERE place_id = ? AND hidden = 0)
			 WHERE id = ?`
		)
		.bind(placeId, placeId, placeId)
		.run();
	return NextResponse.json({ ok: true });
}
