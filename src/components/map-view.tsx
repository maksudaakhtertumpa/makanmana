"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PlaceCard } from "@/lib/places";
import { badge } from "@/lib/halal";
import { Plate } from "@/components/plate";

// Pins: white circle with a small food image; border colour follows the
// halal badge. Selected place: bigger yellow pin. User: blue pulsing dot.
function pinIcon(place: PlaceCard, selected: boolean): L.DivIcon {
	const size = selected ? 52 : 40;
	const border = selected ? "#FEDB71" : badge(place.halal_status).pin;
	return L.divIcon({
		className: "",
		html: `<div class="${selected ? "pin-bob" : ""}" style="width:${size}px;height:${size}px;border-radius:9999px;background:#fff;border:3px solid ${border};box-shadow:0 4px 14px rgba(20,15,31,0.15);display:flex;align-items:center;justify-content:center;overflow:hidden">
			<svg width="${size - 12}" height="${size - 12}" viewBox="0 0 100 100">${
			plateSvg(place.name, place.cuisine, place.id)
		}</svg>
		</div>`,
		iconSize: [size, size],
		iconAnchor: [size / 2, size / 2],
	});
}

function plateSvg(name: string, cuisine: string, id: number | undefined): string {
	// inline the four plate doodles for use inside DivIcon HTML
	const v = variantFor(name, cuisine, id);
	const fills: Record<string, [string, string, string]> = {
		nasi: ["#F3E9D2", "#E0A800", "#F3E9D2"],
		mee: ["#F5D9A8", "#B42318", "#F5D9A8"],
		roti: ["#EBC98A", "#8A5A00", "#EBC98A"],
		satay: ["#D9A05B", "#6B6577", "#D9A05B"],
	};
	const [food, accent] = fills[v];
	if (v === "nasi")
		return `<circle cx="50" cy="50" r="42" fill="${food}"/><circle cx="42" cy="44" r="9" fill="${accent}"/><circle cx="60" cy="54" r="7" fill="#E5484D" opacity="0.7"/><circle cx="52" cy="62" r="6" fill="#1F6B3A" opacity="0.6"/>`;
	if (v === "mee")
		return `<circle cx="50" cy="50" r="42" fill="${food}"/><path d="M28 50 Q 40 30 50 50 T 72 50" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 60 Q 45 40 62 60" stroke="#B42318" stroke-opacity="0.6" stroke-width="4" fill="none" stroke-linecap="round"/>`;
	if (v === "roti")
		return `<circle cx="50" cy="50" r="40" fill="${food}"/><circle cx="50" cy="50" r="28" fill="#DFAF5E"/><circle cx="50" cy="50" r="14" fill="${accent}" opacity="0.8"/>`;
	return `<rect x="42" y="18" width="9" height="64" rx="4.5" fill="#B5B0BC"/><rect x="33" y="26" width="27" height="17" rx="8.5" fill="${food}"/><rect x="33" y="46" width="27" height="15" rx="7.5" fill="${accent}" opacity="0.75"/>`;
}

function variantFor(name: string, cuisine: string, id?: number): string {
	const c = cuisine.toLowerCase();
	if (c.includes("nasi") || c.includes("malay")) return "nasi";
	if (c.includes("mee") || c.includes("noodle") || c.includes("chinese")) return "mee";
	if (c.includes("roti") || c.includes("indian")) return "roti";
	if (c.includes("satay") || c.includes("grill")) return "satay";
	const key = `${id ?? 0}-${name}`;
	return ["nasi", "mee", "roti", "satay"][key.length % 4];
}

export default function MapView({
	places,
	centre,
	userCoords,
	selectedId,
	route,
	onPinClick,
}: {
	places: PlaceCard[];
	centre: { lat: number; lng: number };
	userCoords: { lat: number; lng: number } | null;
	selectedId: number | null;
	route: { lat: number; lng: number } | null;
	onPinClick: (id: number) => void;
}) {
	const divRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const pinsRef = useRef<Map<number, L.Marker>>(new Map());
	const routeRef = useRef<L.Polyline | null>(null);

	useEffect(() => {
		if (!divRef.current || mapRef.current) return;
		const map = L.map(divRef.current, {
			center: [centre.lat, centre.lng],
			zoom: 15,
			zoomControl: false,
			attributionControl: true,
		});
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 19,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);
		mapRef.current = map;
		return () => {
			map.remove();
			mapRef.current = null;
			pinsRef.current.clear();
		};
	}, []);

	// draw / update pins
	useEffect(() => {
		const map = mapRef.current;
		if (!map) return;
		const seen = new Set<number>();
		for (const p of places) {
			seen.add(p.id);
			const marker = pinsRef.current.get(p.id);
			const icon = pinIcon(p, selectedId === p.id);
			if (marker) {
				marker.setIcon(icon);
			} else {
				const m = L.marker([p.lat, p.lng], { icon, riseOnHover: true })
					.addTo(map)
					.on("click", () => onPinClick(p.id));
				pinsRef.current.set(p.id, m);
			}
		}
		for (const [id, marker] of pinsRef.current) {
			if (!seen.has(id)) {
				marker.remove();
				pinsRef.current.delete(id);
			}
		}
	}, [places, selectedId, onPinClick]);

	// user location: blue pulsing dot
	useEffect(() => {
		const map = mapRef.current;
		if (!map || !userCoords) return;
		const icon = L.divIcon({
			className: "",
			html: `<div class="pulse" style="width:16px;height:16px;border-radius:9999px;background:#3B82F6;border:3px solid #fff;box-shadow:0 2px 8px rgba(59,130,246,0.6)"></div>`,
			iconSize: [16, 16],
			iconAnchor: [8, 8],
		});
		const marker = L.marker([userCoords.lat, userCoords.lng], { icon, zIndexOffset: 1000 }).addTo(map);
		return () => {
			marker.remove();
		};
	}, [userCoords]);

	// route: OSRM demo server walking route; fall back to straight dashed line
	useEffect(() => {
		const map = mapRef.current;
		if (!map) return;
		routeRef.current?.remove();
		routeRef.current = null;
		if (!route || !userCoords) return;

		const straight = L.polyline(
			[
				[userCoords.lat, userCoords.lng],
				[route.lat, route.lng],
			],
			{ color: "#E0A800", weight: 4, dashArray: "8 8" }
		).addTo(map);
		routeRef.current = straight;

		let cancelled = false;
		fetch(
			`https://router.project-osrm.org/route/v1/foot/${userCoords.lng},${userCoords.lat};${route.lng},${route.lat}?overview=full&geometries=geojson`
		)
			.then((r) => r.json())
			.then((data) => {
				if (cancelled) return;
				const coords = (data as {
					routes?: { geometry?: { coordinates?: [number, number][] } }[];
				})?.routes?.[0]?.geometry?.coordinates;
				if (!coords || !mapRef.current) return;
				routeRef.current?.remove();
				routeRef.current = L.polyline(
					coords.map(([lng, lat]) => [lat, lng] as [number, number]),
					{ color: "#E0A800", weight: 5 }
				).addTo(mapRef.current);
			})
			.catch(() => {
				// keep the straight dashed line
			});
		return () => {
			cancelled = true;
		};
	}, [route, userCoords]);

	// pan to selected place
	useEffect(() => {
		const map = mapRef.current;
		if (!map || selectedId == null) return;
		const p = places.find((x) => x.id === selectedId);
		if (p) map.panTo([p.lat, p.lng], { animate: true });
	}, [selectedId, places]);

	return (
		<div
			ref={divRef}
			className="w-full h-full bg-map"
			role="application"
			aria-label="Map of halal places in Seri Kembangan"
		/>
	);
}
