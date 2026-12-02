"use client";

import { useState, useCallback } from "react";

// Browser Geolocation API wrapper with a manual "locate" button.
export function useGeo() {
	const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
	const [locating, setLocating] = useState(false);

	const locate = useCallback(() => {
		if (!navigator.geolocation) return;
		setLocating(true);
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
				setLocating(false);
			},
			() => setLocating(false),
			{ enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
		);
	}, []);

	return { coords, locate, locating };
}
