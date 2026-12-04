import { NextResponse } from "next/server";
import { getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// R2-8: internal existence check used by the middleware so unknown place ids
// return a real 404 before the response starts streaming.
export async function GET(
	_req: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) return NextResponse.json({ ok: false }, { status: 404 });
	const db = await getDB();
	const row = await db.prepare(`SELECT 1 AS x FROM places WHERE id = ?`).bind(placeId).first();
	return row ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false }, { status: 404 });
}
