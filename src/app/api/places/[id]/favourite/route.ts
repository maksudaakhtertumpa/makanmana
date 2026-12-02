import { NextResponse } from "next/server";
import { getSessionUser, getDB, logEvent } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(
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
		.prepare(
			`INSERT OR IGNORE INTO favourites (user_id, place_id, list_name) VALUES (?, ?, 'Saved')`
		)
		.bind(user.id, placeId)
		.run();
	if (res.meta.changes > 0) {
		await logEvent({ type: "save", userId: user.id, placeId });
	}
	return NextResponse.json({ ok: true });
}

export async function DELETE(
	_req: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const { id } = await params;
	const placeId = parseInt(id, 10);
	const db = await getDB();
	await db
		.prepare(`DELETE FROM favourites WHERE user_id = ? AND place_id = ?`)
		.bind(user.id, placeId)
		.run();
	return NextResponse.json({ ok: true });
}
