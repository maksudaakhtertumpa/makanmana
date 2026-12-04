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

type LocationCtx = {
	location: ChosenLocation;
	recent: ChosenLocation[];
	setLocation: (loc: ChosenLocation) => void;
	/** true when the chosen point is > 15 km from Seri Kembangan */
	tooFar: boolean;
	resetToDefault: () => void;
	coords: { lat: number; lng: number } | null;
	locate: () => void;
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
				const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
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

	const tooFar =
		Math.hypot(
			(location.lat - DEFAULT_LOCATION.lat) * 111,
			(location.lng - DEFAULT_LOCATION.lng) * 111.32
		) > 15;

	return (
		<Ctx.Provider
			value={{
				location,
				recent,
				setLocation,
				tooFar,
				resetToDefault,
				coords,
				locate,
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
