"use client";

import {
	createContext,
	useContext,
	useCallback,
	useEffect,
	useState,
	type ReactNode,
} from "react";

// O2: default location is always Seri Kembangan centre. The user's chosen
// point lives in localStorage only — never in the DB or logs.

export type ChosenLocation = { lat: number; lng: number; label: string };

export const DEFAULT_LOCATION: ChosenLocation = {
	lat: 3.03333,
	lng: 101.71667,
	label: "Seri Kembangan",
};

const STORAGE_KEY = "makanmana.location";
const RECENT_KEY = "makanmana.recent-areas";

// Privacy: GPS coordinates are rounded to 3 decimals (~100 m) before being
// sent to /api/geocode/reverse or saved — exact user coordinates never leave
// the geolocation callback.
function rounded(lat: number, lng: number) {
	return { lat: Number(lat.toFixed(3)), lng: Number(lng.toFixed(3)) };
}

type LocationCtx = {
	location: ChosenLocation;
	recent: ChosenLocation[];
	setLocation: (loc: ChosenLocation) => void;
	/** true when the chosen point is > 30 km from the nearest live place area (Seri Kembangan) */
	tooFar: boolean;
	/** Sets the default covered area as a manual location (R2-1). */
	setManual: (lat: number, lng: number, label: string) => void;
	/** Clears the saved point back to the default. */
	resetToDefault: () => void;
	coords: { lat: number; lng: number } | null;
	locate: () => void;
	/** Promise version of locate(): resolves with the saved location (R2-2). */
	locateAsync: () => Promise<ChosenLocation | null>;
	locating: boolean;
	gpsDenied: boolean;
};

const Ctx = createContext<LocationCtx | null>(null);

export function UserLocationProvider({ children }: { children: ReactNode }) {
	const [location, setLocationState] = useState<ChosenLocation>(DEFAULT_LOCATION);
	const [recent, setRecent] = useState<ChosenLocation[]>([]);
	const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
	const [locating, setLocating] = useState(false);
	const [gpsDenied, setGpsDenied] = useState(false);

	// hydrate from localStorage after mount (P4: client-only)
	useEffect(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved) {
				const parsed = JSON.parse(saved) as ChosenLocation;
				if (typeof parsed.lat === "number" && typeof parsed.lng === "number" && parsed.label) {
					setLocationState(parsed);
				}
			}
			const rec = localStorage.getItem(RECENT_KEY);
			if (rec) setRecent(JSON.parse(rec).slice(0, 3));
		} catch {
			// ignore corrupt storage
		}
	}, []);

	const setLocation = useCallback((loc: ChosenLocation) => {
		setLocationState(loc);
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
			setRecent((prev) => {
				const next = [loc, ...prev.filter((r) => r.label !== loc.label)].slice(0, 3);
				localStorage.setItem(RECENT_KEY, JSON.stringify(next));
				return next;
			});
		} catch {
			// storage unavailable; keep in memory
		}
	}, []);

	// R2-1: keep the default area available without wiping the saved one —
	// resetToDefault clears the saved point, setManual keeps recents intact.
	const setManual = useCallback(
		(lat: number, lng: number, label: string) => {
			setLocation({ lat, lng, label });
		},
		[setLocation]
	);

	// kept for any callers that really want to clear back to the default
	const resetToDefault = useCallback(() => {
		setLocationState(DEFAULT_LOCATION);
		try {
			localStorage.removeItem(STORAGE_KEY);
		} catch {
			// ignore
		}
	}, []);

	const locate = useCallback(() => {
		if (!navigator.geolocation) {
			setGpsDenied(true);
			return;
		}
		setLocating(true);
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				const pt = rounded(pos.coords.latitude, pos.coords.longitude);
				setCoords(pt);
				setLocating(false);
				// label via reverse geocode, best-effort
				fetch(`/api/geocode/reverse?lat=${pt.lat}&lng=${pt.lng}`)
					.then((r) => (r.ok ? r.json() : Promise.reject()))
					.then((d: unknown) => {
						const label = (d as { label?: string })?.label ?? "My location";
						setLocation({ lat: pt.lat, lng: pt.lng, label });
					})
					.catch(() => setLocation({ lat: pt.lat, lng: pt.lng, label: "My location" }));
			},
			() => {
				setLocating(false);
				setGpsDenied(true);
			},
			{ enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
		);
	}, [setLocation]);

	// R2-2: Promise wrapper around geolocation so the map locate button can
	// fly to the result (or show the blocked message) once it resolves.
	const locateAsync = useCallback((): Promise<ChosenLocation | null> => {
		return new Promise((resolve) => {
			if (!navigator.geolocation) {
				setGpsDenied(true);
				resolve(null);
				return;
			}
			setLocating(true);
			navigator.geolocation.getCurrentPosition(
				(pos) => {
					const pt = rounded(pos.coords.latitude, pos.coords.longitude);
					setCoords(pt);
					setLocating(false);
					fetch(`/api/geocode/reverse?lat=${pt.lat}&lng=${pt.lng}`)
						.then((r) => (r.ok ? r.json() : Promise.reject()))
						.then((d: unknown) => {
							const label = (d as { label?: string })?.label ?? "My location";
							const loc = { lat: pt.lat, lng: pt.lng, label };
							setLocation(loc);
							resolve(loc);
						})
						.catch(() => {
							const loc = { lat: pt.lat, lng: pt.lng, label: "My location" };
							setLocation(loc);
							resolve(loc);
						});
				},
				() => {
					setLocating(false);
					setGpsDenied(true);
					resolve(null);
				},
				{ enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
			);
		});
	}, [setLocation]);

	// R2-1: > 30 km from the covered area (Seri Kembangan) means no coverage
	const tooFar =
		Math.hypot(
			(location.lat - DEFAULT_LOCATION.lat) * 111,
			(location.lng - DEFAULT_LOCATION.lng) * 111.32
		) > 30;

	return (
		<Ctx.Provider
			value={{
				location,
				recent,
				setLocation,
				tooFar,
				setManual,
				resetToDefault,
				coords,
				locate,
				locateAsync,
				locating,
				gpsDenied,
			}}
		>
			{children}
		</Ctx.Provider>
	);
}

export function useUserLocation() {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useUserLocation must be used inside UserLocationProvider");
	return ctx;
}
