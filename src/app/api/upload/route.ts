import { NextResponse } from "next/server";
import { getSessionUser, getDB, getR2 } from "@/lib/server";

export const dynamic = "force-dynamic";

// Photo storage in R2 (certificates and review food photos).
// When R2 is not bound, photos are skipped gracefully.

export async function POST(req: Request) {
	const user = await getSessionUser();
	if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

	const form = await req.formData();
	const file = form.get("photo");
	if (!(file instanceof File) || file.size === 0) {
		return NextResponse.json({ error: "No photo given." }, { status: 400 });
	}
	if (file.size > 5 * 1024 * 1024) {
		return NextResponse.json({ error: "Photo must be under 5 MB." }, { status: 400 });
	}
	if (!file.type.startsWith("image/")) {
		return NextResponse.json({ error: "Only image files." }, { status: 400 });
	}

	const r2 = await getR2();
	if (!r2) {
		return NextResponse.json({ error: "Photo storage is not ready yet." }, { status: 503 });
	}

	const ext = file.type.split("/")[1] ?? "jpg";
	const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
	await r2.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
	return NextResponse.json({ url: `/api/media/${key}` });
}
