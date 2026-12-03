import { NextResponse } from "next/server";
import { getR2 } from "@/lib/server";

export const dynamic = "force-dynamic";

// Serve R2 objects through the worker (no public bucket needed).
export async function GET(
	_req: Request,
	{ params }: { params: Promise<{ key: string[] }> }
) {
	const { key } = await params;
	const path = key.join("/");
	const r2 = await getR2();
	if (!r2) return new NextResponse("Not found", { status: 404 });

	const obj = await r2.get(path);
	if (!obj) return new NextResponse("Not found", { status: 404 });

	const headers = new Headers();
	obj.writeHttpMetadata(headers);
	headers.set("cache-control", "public, max-age=31536000, immutable");
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("Content-Disposition", "inline");
	return new NextResponse(obj.body, { headers });
}
