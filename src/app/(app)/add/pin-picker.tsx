"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Draggable pin on a small map for choosing a place location.
export default function PinPicker({
	pin,
	onPin,
}: {
	pin: { lat: number; lng: number };
	onPin: (p: { lat: number; lng: number }) => void;
}) {
	const divRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const markerRef = useRef<L.Marker | null>(null);

	useEffect(() => {
		if (!divRef.current || mapRef.current) return;
		const map = L.map(divRef.current, {
			center: [pin.lat, pin.lng],
			zoom: 15,
			zoomControl: false,
			attributionControl: true,
		});
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 19,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);
		const icon = L.divIcon({
			className: "",
			html: `<div class="pin-bob" style="width:34px;height:34px;border-radius:9999px;background:#FEDB71;border:3px solid #140F1F;box-shadow:0 4px 14px rgba(20,15,31,0.2)"></div>`,
			iconSize: [34, 34],
			iconAnchor: [17, 17],
		});
		const marker = L.marker([pin.lat, pin.lng], { icon, draggable: true }).addTo(map);
		marker.on("dragend", () => {
			const pos = marker.getLatLng();
			onPin({ lat: pos.lat, lng: pos.lng });
		});
		map.on("click", (e: L.LeafletMouseEvent) => {
			marker.setLatLng(e.latlng);
			onPin({ lat: e.latlng.lat, lng: e.latlng.lng });
		});
		mapRef.current = map;
		markerRef.current = marker;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		const marker = markerRef.current;
		const map = mapRef.current;
		if (!marker || !map) return;
		const cur = marker.getLatLng();
		if (Math.abs(cur.lat - pin.lat) > 1e-6 || Math.abs(cur.lng - pin.lng) > 1e-6) {
			marker.setLatLng([pin.lat, pin.lng]);
			map.panTo([pin.lat, pin.lng]);
		}
	}, [pin]);

	return <div ref={divRef} className="w-full h-full bg-map" aria-label="Pick the place location on the map" />;
}
