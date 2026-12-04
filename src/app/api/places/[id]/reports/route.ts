import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

const REASONS = ["halal_status", "closed", "location_hours", "price_menu", "other"];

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

	const body = (await req.json().catch(() => ({}))) as { reason?: string; note?: string };
	if (!REASONS.includes(body.reason ?? "")) {
		return NextResponse.json({ error: "Pick a reason." }, { status: 400 });
	}

	const db = await getDB();

	// one pending report per user per reason per place (T12)
	const dup = await db
		.prepare(
			`SELECT 1 AS x FROM reports
			 WHERE place_id = ? AND user_id = ? AND reason = ? AND status = 'pending'`
		)
		.bind(placeId, user.id, body.reason)
		.first();
	if (dup) {
		return NextResponse.json(
			{ error: "You already reported this. We'll check it soon." },
			{ status: 409 }
		);
	}

	await db
		.prepare(
			`INSERT INTO reports (place_id, user_id, reason, note, status) VALUES (?, ?, ?, ?, 'pending')`
		)
		.bind(placeId, user.id, body.reason, String(body.note ?? "").slice(0, 300))
		.run();

	return NextResponse.json({ ok: true });
}
