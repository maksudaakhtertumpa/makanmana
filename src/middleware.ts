import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// S5: security headers on every response. CSP allows OpenStreetMap tiles,
// Leaflet inline styles, and Next.js inline bootstrap scripts.
export function middleware(request: NextRequest) {
	const res = NextResponse.next();

	res.headers.set("X-Frame-Options", "DENY");
	res.headers.set("X-Content-Type-Options", "nosniff");
	res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	res.headers.set(
		"Content-Security-Policy",
		[
			"default-src 'self'",
			"img-src 'self' data: blob: https://tile.openstreetmap.org",
			"script-src 'self' 'unsafe-inline' 'unsafe-eval'",
			"style-src 'self' 'unsafe-inline'",
			"font-src 'self' data:",
			"connect-src 'self' https://api.ilmu.ai https://router.project-osrm.org https://nominatim.openstreetmap.org",
			"frame-ancestors 'none'",
			"base-uri 'self'",
			"form-action 'self'",
		].join("; ")
	);

	return res;
}

export const config = {
	matcher: ["/((?!_next/static|_next/image|favicon.svg).*)"],
};
