"use client";

import { useEffect, useState } from "react";
import { useUserLocation } from "@/hooks/use-user-location";
import { distanceKm } from "@/lib/geo";

// R2-1: the Place page distance reads the same location context as Home,
// never a hard-coded point. Above 30 km we show the area label, not a number.
export function DistanceLine({ lat, lng }: { lat: number; lng: number }) {
	const { location } = useUserLocation();
	const [km, setKm] = useState<number | null>(null);
	useEffect(() => {
		setKm(distanceKm(location.lat, location.lng, lat, lng));
	}, [location.lat, location.lng, lat, lng]);

	if (km == null) return null;
	if (km > 30) return <span className="text-[12px] text-muted">Far from you</span>;
	return <span className="text-[12px] text-muted">{km.toFixed(1)} km away</span>;
}

export function UserDistanceKm({ lat, lng }: { lat: number; lng: number }) {
	const { location } = useUserLocation();
	const [km, setKm] = useState<number | null>(null);
	useEffect(() => {
		setKm(distanceKm(location.lat, location.lng, lat, lng));
	}, [location.lat, location.lng, lat, lng]);
	return <>{km != null && km <= 30 ? km : null}</>;
}
