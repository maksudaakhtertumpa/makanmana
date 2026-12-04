import { NextResponse } from "next/server";
import { getSessionUser, getDB } from "@/lib/server";

export const dynamic = "force-dynamic";

// Add a dish (T6): users submit as pending, admins go live directly.
// Validation: name 1-60 chars, price 0-500.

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

	const body = (await req.json().catch(() => ({}))) as {
		name?: string;
		price?: number | null;
		is_popular?: boolean;
	};
	const name = String(body.name ?? "").trim().slice(0, 60);
	if (!name) return NextResponse.json({ error: "Give the dish a name." }, { status: 400 });
	let price: number | null = null;
	if (body.price != null && body.price !== ("" as unknown)) {
		const n = Number(body.price);
		if (!(n >= 0 && n <= 500)) {
			return NextResponse.json({ error: "Price must be RM0 to RM500." }, { status: 400 });
		}
		price = Math.round(n * 100) / 100;
	}

	const db = await getDB();
	const place = await db
		.prepare(`SELECT id FROM places WHERE id = ?`)
		.bind(placeId)
		.first();
	if (!place) return NextResponse.json({ error: "Unknown place." }, { status: 404 });

	await db
		.prepare(
			`INSERT INTO menu_items (place_id, name, price, is_popular, status, created_by)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
		.bind(placeId, name, price, body.is_popular ? 1 : 0, user.role === "admin" ? "live" : "pending", user.id)
		.run();

	return NextResponse.json({ ok: true, status: user.role === "admin" ? "live" : "pending" });
}
