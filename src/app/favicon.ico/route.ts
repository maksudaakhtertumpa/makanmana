import { NextResponse } from "next/server";

// R2-8: browsers request /favicon.ico by default; serve the bowl SVG.
export async function GET() {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#FEDB71"/><path d="M14 34a18 18 0 0 0 36 0z" fill="#B45309"/><path d="M40 12c1 2 3 3 3 5s-2 3-3 5M46 12c1 2 3 3 3 5s-2 3-3 5" stroke="#B45309" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
	return new NextResponse(svg, {
		headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
	});
}
