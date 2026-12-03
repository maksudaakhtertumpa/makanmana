import { NextResponse } from "next/server";
import { logEvent } from "@/lib/server";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Client-side search logging; the query itself stays on the client for results.
export async function POST(req: Request) {
	// S4: 30 searches per minute per IP
	const ip = clientIp(req);
	const rl = await checkRateLimit("search-min", ip, 30, 60);
	if (!rl.allowed) {
		return NextResponse.json({ ok: false }, { status: 429 });
	}
	const body = (await req.json().catch(() => ({}))) as { query?: string };
	const query = String(body.query ?? "").trim().slice(0, 100);
	if (query) {
		// S2: privacy — search events store the query only, never the userId
		await logEvent({ type: "search", query });
	}
	return NextResponse.json({ ok: true });
}
