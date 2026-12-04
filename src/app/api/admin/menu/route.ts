import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// Admin actions on menu items (T6): approve -> live, reject/delete.
export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user || user.role !== "admin") {
		return NextResponse.json({ error: "Admin only." }, { status: 403 });
	}

	const body = (await req.json().catch(() => ({}))) as { id?: number; action?: string };
	const id = body.id;
	const action = body.action;
	if (!id || !["approve", "reject", "delete"].includes(action ?? "")) {
		return NextResponse.json({ error: "Bad request." }, { status: 400 });
	}

	const db = await getDB();
	if (action === "approve") {
		await db
			.prepare(`UPDATE menu_items SET status = 'live' WHERE id = ?`)
			.bind(id)
			.run();
	} else if (action === "reject") {
		await db
			.prepare(`UPDATE menu_items SET status = 'rejected' WHERE id = ?`)
			.bind(id)
			.run();
	} else {
		await db.prepare(`DELETE FROM menu_items WHERE id = ?`).bind(id).run();
	}

	// keep the place price range in step with its live menu
	const row = await db
		.prepare(`SELECT place_id FROM menu_items WHERE id = ?`)
		.bind(id)
		.first<{ place_id: number }>();
	if (row) {
		await recalcPriceRange(db, row.place_id);
	}

	return NextResponse.json({ ok: true });
}

export async function recalcPriceRange(db: D1Database, placeId: number) {
	await db
		.prepare(
			`UPDATE places SET
				price_min = (SELECT MIN(price) FROM menu_items WHERE place_id = ? AND status = 'live' AND price IS NOT NULL),
				price_max = (SELECT MAX(price) FROM menu_items WHERE place_id = ? AND status = 'live' AND price IS NOT NULL)
			 WHERE id = ?`
		)
		.bind(placeId, placeId, placeId)
		.run()
		// older rows may not have the columns yet; never break the action
		.catch(() => {});
}
