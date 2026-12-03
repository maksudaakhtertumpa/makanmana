"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PlaceCard } from "@/lib/places";
import { badge } from "@/lib/halal";
import { cuisineGroup } from "@/lib/cuisine";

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
	// inline plate doodles for DivIcon HTML, picked by cuisine group like Plate
	const v = variantFor(name, cuisine);
	const fills: Record<string, [string, string, string]> = {
		nasi: ["#F3E9D2", "#E0A800", "#F3E9D2"],
		mee: ["#F5D9A8", "#B42318", "#F5D9A8"],
		roti: ["#EBC98A", "#8A5A00", "#EBC98A"],
		grill: ["#D9A05B", "#6B6577", "#D9A05B"],
		burger: ["#EBC285", "#8A5A00", "#EBC285"],
		cup: ["#F1E6D4", "#B42318", "#F1E6D4"],
		cake: ["#F6D8C3", "#E5484D", "#F6D8C3"],
		pizza: ["#F3D9A0", "#C0392B", "#F3D9A0"],
		friedchicken: ["#E8C07A", "#B42318", "#E8C07A"],
		sandwich: ["#EBC285", "#1F6B3A", "#EBC285"],
		sushi: ["#F1E6D4", "#B42318", "#F1E6D4"],
	};
	const [food, accent] = fills[v];
	if (v === "nasi")
		return `<circle cx="50" cy="50" r="42" fill="${food}"/><circle cx="42" cy="44" r="9" fill="${accent}"/><circle cx="60" cy="54" r="7" fill="#E5484D" opacity="0.7"/><circle cx="52" cy="62" r="6" fill="#1F6B3A" opacity="0.6"/>`;
	if (v === "mee")
		return `<circle cx="50" cy="50" r="42" fill="${food}"/><path d="M28 50 Q 40 30 50 50 T 72 50" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 60 Q 45 40 62 60" stroke="#B42318" stroke-opacity="0.6" stroke-width="4" fill="none" stroke-linecap="round"/>`;
	if (v === "roti")
		return `<circle cx="50" cy="50" r="40" fill="${food}"/><circle cx="50" cy="50" r="28" fill="#DFAF5E"/><circle cx="50" cy="50" r="14" fill="${accent}" opacity="0.8"/>`;
	if (v === "burger")
		return `<path d="M28 40 Q 50 24 72 40 Z" fill="${accent}"/><rect x="28" y="40" width="44" height="8" rx="4" fill="#1F6B3A" opacity="0.7"/><rect x="30" y="48" width="40" height="10" rx="5" fill="${food}"/><path d="M28 58 Q 50 70 72 58 Z" fill="${accent}"/>`;
	if (v === "cup")
		return `<path d="M36 40 h28 v18 a14 14 0 0 1 -28 0 Z" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/><path d="M64 44 q10 4 0 12" fill="none" stroke="${accent}" stroke-width="3"/>`;
	if (v === "cake")
		return `<path d="M34 52 h32 l4 20 h-40 Z" fill="${food}"/><circle cx="50" cy="44" r="7" fill="${accent}"/><line x1="50" y1="44" x2="50" y2="36" stroke="#B5B0BC" stroke-width="2"/><circle cx="50" cy="34" r="3.5" fill="#E0A800"/>`;
	if (v === "pizza")
		return `<circle cx="50" cy="52" r="42" fill="${food}"/><circle cx="50" cy="52" r="42" fill="none" stroke="${accent}" stroke-width="6" stroke-dasharray="5 9"/><circle cx="40" cy="46" r="6" fill="${accent}"/><circle cx="60" cy="54" r="6" fill="#1F6B3A" opacity="0.7"/><circle cx="50" cy="64" r="5" fill="#E0A800"/>`;
	if (v === "friedchicken")
		return `<circle cx="50" cy="50" r="38" fill="${food}"/><circle cx="38" cy="42" r="11" fill="${accent}" opacity="0.9"/><circle cx="60" cy="46" r="10" fill="${accent}" opacity="0.9"/><circle cx="49" cy="62" r="10" fill="${accent}" opacity="0.9"/>`;
	if (v === "sandwich")
		return `<rect x="28" y="34" width="44" height="11" rx="5.5" fill="${food}"/><rect x="26" y="46" width="48" height="7" rx="3.5" fill="#1F6B3A" opacity="0.7"/><rect x="28" y="54" width="44" height="8" rx="4" fill="${accent}" opacity="0.6"/><rect x="30" y="63" width="40" height="9" rx="4.5" fill="${food}"/>`;
	if (v === "sushi")
		return `<rect x="28" y="34" width="44" height="18" rx="9" fill="${food}"/><rect x="31" y="37" width="38" height="9" rx="4.5" fill="#E5484D" opacity="0.8"/><rect x="28" y="54" width="44" height="13" rx="6.5" fill="${food}"/><rect x="31" y="57" width="38" height="8" rx="4" fill="#E5484D" opacity="0.8"/>`;
	return `<rect x="32" y="22" width="36" height="8" rx="4" fill="${accent}" opacity="0.55"/><rect x="30" y="32" width="40" height="14" rx="6" fill="${food}"/><rect x="30" y="48" width="40" height="14" rx="6" fill="${accent}" opacity="0.8"/><rect x="34" y="66" width="32" height="6" rx="3" fill="#B5B0BC"/>`;
}

const PIN_NAME_KEYWORDS: Array<[RegExp, string]> = [
	[/pizza|domino/i, "pizza"],
	[/kfc|chicken|marrybrown|richeese|ayam/i, "friedchicken"],
	[/burger|mcdonald/i, "burger"],
	[/subway/i, "sandwich"],
	[/sushi/i, "sushi"],
	[/tealive|zus|coffee|kopi|tea|cha\b|mixue|coolblog|starbucks/i, "cup"],
	[/laksa|mee|noodle/i, "mee"],
	[/cake|secret recipe|baker|llaollao|berry/i, "cake"],
];

function variantFor(name: string, cuisine: string): string {
	const n = name.toLowerCase();
	for (const [re, v] of PIN_NAME_KEYWORDS) {
		if (re.test(n)) return v;
	}
	return variantForGroup(cuisine);
}

function variantForGroup(cuisine: string): string {
	const group = cuisineGroup(cuisine);
	switch (group) {
		case "Malay": return "nasi";
		case "Indian": return "roti";
		case "Chinese": return "mee";
		case "Middle Eastern":
		case "Western": return "grill";
		case "Fast food": return "burger";
		case "Cafe & Dessert": return "cake";
		default: return "nasi";
	}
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
