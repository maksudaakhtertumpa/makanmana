import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// Admin actions on reviews: hide / unhide, and refresh the place aggregate.
export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user || user.role !== "admin") {
		return NextResponse.json({ error: "Admin only." }, { status: 403 });
	}

	const body = (await req.json().catch(() => ({}))) as { id?: number; action?: string };
	if (!body.id || !["hide", "unhide"].includes(body.action ?? "")) {
		return NextResponse.json({ error: "Bad request." }, { status: 400 });
	}

	const db = await getDB();
	const review = await db
		.prepare(`SELECT place_id FROM reviews WHERE id = ?`)
		.bind(body.id)
		.first<{ place_id: number }>();
	if (!review) return NextResponse.json({ error: "Review not found." }, { status: 404 });

	await db
		.prepare(`UPDATE reviews SET hidden = ? WHERE id = ?`)
		.bind(body.action === "hide" ? 1 : 0, body.id)
		.run();

	await db
		.prepare(
			`UPDATE places SET
				avg_rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE place_id = ? AND hidden = 0),
				review_count = (SELECT COUNT(*) FROM reviews WHERE place_id = ? AND hidden = 0)
			 WHERE id = ?`
		)
		.bind(review.place_id, review.place_id, review.place_id)
		.run();

	return NextResponse.json({ ok: true });
}
