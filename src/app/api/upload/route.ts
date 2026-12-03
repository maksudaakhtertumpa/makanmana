import { NextResponse } from "next/server";
import { getSessionUser, getR2 } from "@/lib/server";
import { allowedImage, mediaKey } from "@/lib/upload";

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
	const check = allowedImage(file);
	if (!check.ok) {
		return NextResponse.json({ error: check.reason }, { status: 400 });
	}

	const r2 = await getR2();
	if (!r2) {
		return NextResponse.json({ error: "Photo storage is not ready yet." }, { status: 503 });
	}

	const key = mediaKey("uploads", check.ext);
	await r2.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
	return NextResponse.json({ url: `/api/media/${key}` });
}
