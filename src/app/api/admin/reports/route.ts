import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// Admin actions on reports: resolve / dismiss, optionally change halal status
// or hide the place as part of resolving a halal report.
export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user || user.role !== "admin") {
		return NextResponse.json({ error: "Admin only." }, { status: 403 });
	}

	const body = (await req.json().catch(() => ({}))) as {
		id?: number;
		action?: string;
		halal_status?: string;
		hide?: boolean;
	};
	const id = body.id;
	const action = body.action;
	if (!id || !["resolve", "dismiss"].includes(action ?? "")) {
		return NextResponse.json({ error: "Bad request." }, { status: 400 });
	}

	const db = await getDB();

	if (action === "resolve") {
		const report = await db
			.prepare(`SELECT place_id, reason FROM reports WHERE id = ?`)
			.bind(id)
			.first<{ place_id: number; reason: string }>();
		if (report) {
			if (report.reason === "closed" || body.hide) {
				await db.prepare(`UPDATE places SET status = 'hidden' WHERE id = ?`).bind(report.place_id).run();
			}
			if (report.reason === "halal_status" && body.halal_status) {
				await db
					.prepare(`UPDATE places SET halal_status = ?, verified_at = datetime('now') WHERE id = ?`)
					.bind(body.halal_status, report.place_id)
					.run();
			}
		}
		await db.prepare(`UPDATE reports SET status = 'resolved' WHERE id = ?`).bind(id).run();
	} else {
		await db.prepare(`UPDATE reports SET status = 'dismissed' WHERE id = ?`).bind(id).run();
	}
	return NextResponse.json({ ok: true });
}
