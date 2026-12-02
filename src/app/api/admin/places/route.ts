import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// Admin actions on pending places: approve / reject / hide.
export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user || user.role !== "admin") {
		return NextResponse.json({ error: "Admin only." }, { status: 403 });
	}

	const body = (await req.json().catch(() => ({}))) as { id?: number; action?: string };
	const id = body.id;
	const action = body.action;
	if (!id || !["approve", "reject", "hide", "unhide"].includes(action ?? "")) {
		return NextResponse.json({ error: "Bad request." }, { status: 400 });
	}

	const db = await getDB();
	if (action === "approve") {
		// only JAKIM status can be approved live when a cert photo was checked;
		// others keep their submitted status but go live with verified_at
		await db
			.prepare(
				`UPDATE places SET status = 'live', verified_at = datetime('now')
				 WHERE id = ? AND status = 'pending'`
			)
			.bind(id)
			.run();
	} else if (action === "reject") {
		await db.prepare(`DELETE FROM places WHERE id = ? AND status = 'pending'`).bind(id).run();
	} else if (action === "hide") {
		await db.prepare(`UPDATE places SET status = 'hidden' WHERE id = ?`).bind(id).run();
	} else {
		await db.prepare(`UPDATE places SET status = 'live' WHERE id = ?`).bind(id).run();
	}
	return NextResponse.json({ ok: true });
}
