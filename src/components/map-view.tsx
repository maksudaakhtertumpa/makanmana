"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import type { PlaceCard } from "@/lib/places";
import { badge } from "@/lib/halal";
import { cuisineGroup } from "@/lib/cuisine";

// Pins: white circle with a small food image; the ring colour follows the
// halal status (T9). Selected place: bigger, yellow ring. User: blue pulsing dot.
function pinIcon(place: PlaceCard, selected: boolean): L.DivIcon {
	const size = selected ? 48 : 36;
	const v = pinVariantFor(place.name, place.cuisine);
	const group = cuisineGroup(place.cuisine);
	const colour = PIN_COLOUR[group] ?? "#52525B";
	const border = selected ? "#E0A800" : (badge(place.halal_status).pin ?? "#FFFFFF");
	return L.divIcon({
		className: "",
		html: `<div class="${selected ? "pin-bob" : ""}" role="img" aria-label="${escapeHtml(place.name)} – ${escapeHtml(badge(place.halal_status).label)}" title="${escapeHtml(place.name)} – ${escapeHtml(badge(place.halal_status).label)}" style="width:${size}px;height:${size}px;border-radius:9999px;background:#fff;border:3px solid ${border};box-shadow:0 4px 14px rgba(20,15,31,0.18);display:flex;align-items:center;justify-content:center">
			<svg width="${size - 14}" height="${size - 14}" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${PIN_VARIANTS[v]}</svg>
		</div>`,
		iconSize: [size, size],
		iconAnchor: [size / 2, size / 2],
	});
}


// Lucide icon paths for map pins (inline SVG in DivIcon HTML).
// Variant chosen by name keywords then cuisine group, same as FoodIcon.
const PIN_VARIANTS: Record<string, string> = {
	pizza: '<path d="M15 8.5a1.5 1.5 0 0 1 1.5-1.5v0a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1-1.5 1.5v0A1.5 1.5 0 0 1 15 8.5Z" fill="currentColor" stroke="none"/><path d="M8.5 11.5a1.5 1.5 0 0 1 1.5-1.5v0a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1-1.5 1.5v0a1.5 1.5 0 0 1-1.5-1.5Z" fill="currentColor" stroke="none"/><path d="M12.6 15.4a1.5 1.5 0 0 1 1.5-1.5v0a1.5 1.5 0 0 1 1.5 1.5v0a1.5 1.5 0 0 1-1.5 1.5v0a1.5 1.5 0 0 1-1.5-1.5Z" fill="currentColor" stroke="none"/><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z"/><path d="m5.5 5.5 13 13"/>',
	drumstick: '<path d="M15.45 15.5a2.25 2.25 0 0 1 2.9 2.9l-1.6 2.1a1 1 0 0 1-1.4.17l-.84-.83a1 1 0 0 1 0-1.41l.8-.8"/><path d="M18.5 5.5c1.5 1.5 1.72 3.9 1.5 5.5-.3 2.25-1.5 3.5-3 5s-2.75 2.7-5 3c-1.6.22-4-.2-5.5-1.7-1.5-1.5-1.7-3.9-1.5-5.5.3-2.25 1.5-3.5 3-5s2.75-2.7 5-3c1.6-.22 4 .2 5.5 1.7Z"/><path d="m11.5 11.5-6-6"/><circle cx="4.5" cy="4.5" r="1.5"/>',
	sandwich: '<path d="M3 12c0-2.8 4.03-5 9-5s9 2.2 9 5c0 .9-.4 1.7-1 2.4V19a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4.6c-.6-.7-1-1.5-1-2.4Z"/><path d="M4 14h16v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-1Z"/>',
	fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 0 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.32"/><path d="m10 46-5 5"/><path d="M14 2 8.5 7.5"/>',
	coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
	cupsoda: '<path d="M18 2h2v3h-2z"/><path d="M18 8h2v3h-2z"/><path d="M17 4h4v3h-4z"/><path d="M6 6h9l1 13H5L6 6Z"/><path d="M6 19a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2"/>',
	cakeslice: '<path d="M9 4h6l3 5-4.5 2.5L9 9l3-5Z"/><path d="m12 22 6-3-6-3-3 3-6-3 6 3Z"/><path d="m9 8-3 3"/><path d="m15 11 3 2"/>',
	soup: '<path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5Z"/><path d="M8 7 9 4"/><path d="M12 7l1-3"/><path d="M16 7l1-3"/><circle cx="9" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1" fill="currentColor" stroke="none"/>',
	utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h1a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
	flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z"/>',
};

const PIN_KEYWORDS: Array<[RegExp, string]> = [
	[/pizza|domino/i, "pizza"],
	[/kfc|chicken|marrybrown|richeese|ayam/i, "drumstick"],
	[/burger|mcdonald/i, "sandwich"],
	[/subway/i, "sandwich"],
	[/sushi/i, "fish"],
	[/tealive|zus|coffee|kopi|cafe|starbucks/i, "coffee"],
	[/tea|cha\b|mixue|coolblog|llaollao/i, "cupsoda"],
	[/cake|secret recipe|baker|berry|dessert/i, "cakeslice"],
	[/laksa|mee|noodle|soup/i, "soup"],
	[/seafood|ikan/i, "fish"],
	[/nasi|lemak|warung/i, "utensils"],
	[/roti|canai|curry|mamak/i, "flame"],
];

const GROUP_PIN: Record<string, string> = {
	Malay: "utensils",
	Chinese: "soup",
	Indian: "flame",
	Western: "sandwich",
	"Fast food": "drumstick",
	"Middle Eastern": "flame",
	"Japanese & Korean": "fish",
	"Cafe & Dessert": "coffee",
	Other: "utensils",
};

const PIN_COLOUR: Record<string, string> = {
	Malay: "#B45309",
	Chinese: "#C2410C",
	Indian: "#4338CA",
	Western: "#15803D",
	"Fast food": "#B91C1C",
	"Middle Eastern": "#7C3AED",
	"Japanese & Korean": "#0F766E",
	"Cafe & Dessert": "#BE185D",
	Other: "#52525B",
};

function escapeHtml(s: string): string {
	return s.replace(/[&<>"']/g, (c) =>
		({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
	);
}

function pinVariantFor(name: string, cuisine: string): string {
	const n = name.toLowerCase();
	for (const [re, v] of PIN_KEYWORDS) {
		if (re.test(n)) return v;
	}
	const g = cuisineGroup(cuisine);
	return GROUP_PIN[g] ?? "utensils";
}

export default function MapView({
	places,
	centre,
	userCoords,
	selectedId,
	focusId,
	focusIds,
	route,
	mapLabel,
	onPinClick,
	onVisibleChange,
}: {
	places: PlaceCard[];
	centre: { lat: number; lng: number };
	userCoords: { lat: number; lng: number } | null;
	selectedId: number | null;
	focusId: number | null;
	focusIds: number[];
	route: { lat: number; lng: number } | null;
	mapLabel?: string;
	onPinClick: (id: number) => void;
	onVisibleChange?: (ids: number[]) => void;
}) {
	const divRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const pinsRef = useRef<Map<number, L.Marker>>(new Map());
	const clusterRef = useRef<L.MarkerClusterGroup | L.LayerGroup | null>(null);
	const routeRef = useRef<L.Polyline | null>(null);

	useEffect(() => {
		if (!divRef.current || mapRef.current) return;
		let ro: ResizeObserver | null = null;
		let disposed = false;
		let remeasure: () => void = () => {};

		// leaflet.markercluster 2.x is a pure ES module: it exports the
		// MarkerClusterGroup class rather than patching a global L, so import
		// the class directly. Fall back to a plain layer group if the plugin
		// fails to load — never crash the page.
		(window as unknown as { L?: typeof L }).L = L;
		let cluster: L.LayerGroup = L.layerGroup();
		const clusterReady = import("leaflet.markercluster")
			.catch(() => {
				// plugin failed to load; plain layer group is already in place
			})
			.then((mod) => {
				if (disposed) return;
				const MC = mod?.MarkerClusterGroup;
				if (typeof MC !== "function") return;
				const group = new MC({
					spiderfyOnMaxZoom: true,
					showCoverageOnHover: false,
					maxClusterRadius: 40,
				}) as unknown as L.LayerGroup;
				// also honour the legacy global-function plugin shape
				const fromGlobal =
					typeof (L as unknown as { markerClusterGroup?: unknown }).markerClusterGroup === "function"
						? (
								L as unknown as {
									markerClusterGroup: (o: Record<string, unknown>) => L.LayerGroup;
								}
							).markerClusterGroup({
								spiderfyOnMaxZoom: true,
								showCoverageOnHover: false,
								maxClusterRadius: 40,
							})
						: null;
				const chosen = fromGlobal ?? group;
				// move any already-drawn pins into the cluster
				for (const marker of pinsRef.current.values()) {
					cluster.removeLayer(marker);
					chosen.addLayer(marker);
				}
				cluster = chosen;
				clusterRef.current = chosen;
				if (mapRef.current) chosen.addTo(mapRef.current);
			});

		try {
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
			// T9: grey-tiles fix — re-measure after mount, on resize and on
			// orientation change so Leaflet knows the real container size.
			remeasure = () => map.invalidateSize();
			requestAnimationFrame(remeasure);
			ro = new ResizeObserver(remeasure);
			ro.observe(divRef.current);
			window.addEventListener("orientationchange", remeasure);
			// zoom buttons bottom-right on tablet/laptop only
			if (window.innerWidth >= 768) {
				L.control.zoom({ position: "bottomright" }).addTo(map);
			}
			cluster.addTo(map);
			clusterRef.current = cluster;
			mapRef.current = map;
		} catch (e) {
			// a map error must never take down the whole page
			console.error("[MapView] init failed", e);
			clusterReady.catch(() => {});
			return;
		}

		return () => {
			disposed = true;
			ro?.disconnect();
			window.removeEventListener("orientationchange", remeasure);
			try {
				mapRef.current?.remove();
			} catch {
				// already gone
			}
			mapRef.current = null;
			pinsRef.current.clear();
			clusterRef.current = null;
		};
	}, []);

	// draw / update pins (clustered)
	useEffect(() => {
		const map = mapRef.current;
		const cluster = clusterRef.current;
		if (!map || !cluster) return;
		const seen = new Set<number>();
		for (const p of places) {
			seen.add(p.id);
			const marker = pinsRef.current.get(p.id);
			const icon = pinIcon(p, selectedId === p.id);
			if (marker) {
				marker.setIcon(icon);
			} else {
				const m = L.marker([p.lat, p.lng], { icon, riseOnHover: true, keyboard: true })
					.on("click", () => onPinClick(p.id));
				cluster.addLayer(m);
				pinsRef.current.set(p.id, m);
			}
		}
		for (const [id, marker] of pinsRef.current) {
			if (!seen.has(id)) {
				cluster.removeLayer(marker);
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

	// R2-2: centre on the location (or chosen area) when no ?place= focus
	useEffect(() => {
		const map = mapRef.current;
		if (!map || focusId != null || focusIds.length > 0) return;
		map.setView([centre.lat, centre.lng], map.getZoom() < 14 ? 14 : map.getZoom());
	}, [centre.lat, centre.lng]);

	// pan to selected place
	useEffect(() => {
		const map = mapRef.current;
		if (!map || selectedId == null) return;
		const p = places.find((x) => x.id === selectedId);
		if (p) map.panTo([p.lat, p.lng], { animate: true });
	}, [selectedId, places]);

	// focus from URL: fly to the place at zoom 17, offset so the sheet
	// does not cover the pin (phone only). Runs after pins are drawn.
	useEffect(() => {
		const map = mapRef.current;
		if (!map || focusId == null) return;
		const p = places.find((x) => x.id === focusId);
		if (!p) return;
		const size = map.getSize();
		// a hidden container (e.g. the desktop side panel on a phone-width
		// viewport) measures 0×0 and makes unproject produce NaN, which throws
		// "Invalid LatLng object" from Leaflet — pan only when measurable.
		if (size.x === 0 || size.y === 0) return;
		const sheetH = typeof window !== "undefined" && window.innerWidth < 640 ? 300 : 0;
		const target = map.project([p.lat, p.lng], 17).add([0, sheetH / 2]);
		const ll = map.unproject(target, 17);
		if (!Number.isFinite(ll.lat) || !Number.isFinite(ll.lng)) return;
		map.flyTo(ll, 17, { duration: 0.6 });
	}, [focusId, places]);

	// multi-place focus: fit bounds to the ids, pad a little
	useEffect(() => {
		const map = mapRef.current;
		if (!map || focusIds.length === 0) return;
		const pts = places
			.filter((p) => focusIds.includes(p.id))
			.map((p) => [p.lat, p.lng] as [number, number]);
		if (pts.length === 0) return;
		if (pts.length === 1) {
			map.setView(pts[0], 16);
		} else {
			map.fitBounds(L.latLngBounds(pts).pad(0.25));
		}
	}, [focusIds, places]);

	// report which pins are inside the current view (tablet/laptop list)
	useEffect(() => {
		const map = mapRef.current;
		if (!map || !onVisibleChange) return;
		const report = () => {
			const b = map.getBounds();
			onVisibleChange(places.filter((p) => b.contains([p.lat, p.lng])).map((p) => p.id));
		};
		report();
		map.on("moveend", report);
		return () => {
			map.off("moveend", report);
		};
	}, [places, onVisibleChange]);

	return (
		<div
			ref={divRef}
			className="w-full h-full bg-map"
			role="application"
			aria-label={mapLabel ?? "Map of halal places"}
		/>
	);
}
