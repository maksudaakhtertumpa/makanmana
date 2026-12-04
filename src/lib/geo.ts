// Seri Kembangan, Selangor: centre point and radius from the build plan.
export const AREA_CENTRE = { lat: 3.03333, lng: 101.71667 };
export const AREA_RADIUS_KM = 6;

export function distanceKm(
	lat1: number,
	lng1: number,
	lat2: number,
	lng2: number
): number {
	const R = 6371;
	const toRad = (d: number) => (d * Math.PI) / 180;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return Math.round(R * 2 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

// Walking time at about 80 m per minute (estimate, per spec).
export function walkMinutes(km: number): number {
	return Math.max(1, Math.round((km * 1000) / 80));
}

// Rough driving estimate at 30 km/h in town traffic.
export function driveMinutes(km: number): number {
	return Math.max(1, Math.round((km / 30) * 60));
}

// "" when the price is unknown (level 0) — never a made-up default.
export function priceLabel(level: number): string {
	return ["", "RM 1–10", "RM 10–30", "RM 30+"][level] ?? "";
}

// Price text for cards (T6): prefer the live-menu range (RM 6–12 / RM 8),
// fall back to the coarse level label, "" when unknown.
export function priceText(
	p: { price_min: number | null; price_max: number | null; price_level: number }
): string {
	if (p.price_min != null) {
		return p.price_min === p.price_max
			? `RM ${p.price_min}`
			: `RM ${p.price_min}–${p.price_max}`;
	}
	return priceLabel(p.price_level);
}

export const DIRECTION_LINKS = {
	google: (lat: number, lng: number) =>
		`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
	waze: (lat: number, lng: number) =>
		`https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
	// R2-3: Grab app deep link; callers fall back to the web booking page.
	grabApp: (lat: number, lng: number) =>
		`grab://open?screenType=BOOKING&dropOffLatitude=${lat}&dropOffLongitude=${lng}`,
	grabWeb: () => `https://www.grab.com/my/transport/`,
};

// Opens the Grab app via deep link; if it does not open within 800 ms,
// falls back to the Grab web booking page (R2-3).
export function openGrab(lat: number, lng: number) {
	const fallback = setTimeout(() => {
		window.location.href = DIRECTION_LINKS.grabWeb();
	}, 800);
	const clear = () => clearTimeout(fallback);
	window.addEventListener("pagehide", clear, { once: true });
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "hidden") clear();
	}, { once: true });
	window.location.href = DIRECTION_LINKS.grabApp(lat, lng);
}
