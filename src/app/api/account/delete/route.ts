import { NextResponse } from "next/server";
import { getAuthInstance, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
	const auth = await getAuthInstance();
	const session = await auth.api.getSession({ headers: req.headers });
	if (!session?.user) {
		return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
	}
	const userId = session.user.id;

	// remove user's app data, then the auth account (cascades sessions/accounts)
	const db = await getDB();
	await db.batch([
		db.prepare(`DELETE FROM reviews WHERE user_id = ?`).bind(userId),
		db.prepare(`DELETE FROM reports WHERE user_id = ?`).bind(userId),
		db.prepare(`DELETE FROM favourites WHERE user_id = ?`).bind(userId),
		db.prepare(`UPDATE places SET created_by = NULL WHERE created_by = ?`).bind(userId),
		db.prepare(`DELETE FROM user WHERE id = ?`).bind(userId),
	]);

	return NextResponse.redirect(new URL("/?deleted=1", req.url), { status: 303 });
}
