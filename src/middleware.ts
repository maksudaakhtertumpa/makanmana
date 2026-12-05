import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// S5: security headers on every response. CSP allows OpenStreetMap tiles,
// Leaflet inline styles, and Next.js inline bootstrap scripts.
export async function middleware(request: NextRequest) {
	const res = NextResponse.next();

	// R2-8: /places/<id> must return a real 404. The (app) layout awaits the
	// session (headers) before children render, so notFound() inside the page
	// can no longer change the status of the streamed response. Check the id
	// here with a subrequest and return the 404 page before streaming starts.
	const m = request.nextUrl.pathname.match(/^\/places\/(\d+)(?:\/|$)/);
	if (m) {
		try {
			const check = await fetch(new URL(`/api/places/${m[1]}/exists`, request.nextUrl.origin), {
				headers: { "x-internal": "1" },
			});
			if (check.status === 404) {
				const url = request.nextUrl.clone();
				url.pathname = "/places/not-found";
				url.search = `?from=${encodeURIComponent(request.nextUrl.pathname)}`;
				return NextResponse.rewrite(url, { status: 404 });
			}
		} catch {
			// subrequest failed; let the page decide
		}
	}

	res.headers.set("X-Frame-Options", "DENY");
	res.headers.set("X-Content-Type-Options", "nosniff");
	res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	// a phone must never sit on a stale HTML build (only hashed static
	// chunks are immutable); force revalidation of every document response
	res.headers.set("Cache-Control", "no-cache");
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
	matcher: ["/((?!_next/static|_next/image|favicon.svg|favicon.ico).*)"],
};
