import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const body = (await req.json().catch(() => ({}))) as { language?: string };
	const lang = body.language === "ms" ? "ms" : "en";

	const db = await getDB();
	await db.prepare(`UPDATE user SET language = ? WHERE id = ?`).bind(lang, user.id).run();
	return NextResponse.json({ ok: true });
}
