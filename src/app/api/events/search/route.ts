import { NextResponse } from "next/server";
import { getSessionUser, logEvent } from "@/lib/server";

export const dynamic = "force-dynamic";

// Client-side search logging; the query itself stays on the client for results.
export async function POST(req: Request) {
	const user = await getSessionUser();
	const body = (await req.json().catch(() => ({}))) as { query?: string };
	const query = String(body.query ?? "").trim().slice(0, 100);
	if (query) {
		await logEvent({ type: "search", userId: user?.id ?? null, query });
	}
	return NextResponse.json({ ok: true });
}
