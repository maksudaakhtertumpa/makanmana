"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { MapPin, Navigation, Footprints, Car, ArrowUp, X } from "lucide-react";
import { useGeo } from "@/hooks/use-geo";
import type { PlaceCard } from "@/lib/places";
import { HalalBadge } from "@/components/badges";
import { walkMinutes, driveMinutes, DIRECTION_LINKS } from "@/lib/geo";
import { formatHours, HOURS_UNKNOWN } from "@/lib/hours";

// Leaflet needs window; load the map itself lazily.
const MapView = dynamic(() => import("@/components/map-view"), {
	ssr: false,
	loading: () => (
		<div className="w-full h-full bg-map flex items-center justify-center">
			<p className="text-muted text-sm">Loading map…</p>
		</div>
	),
});

export function MapClient({ places }: { places: PlaceCard[] }) {
	const { coords, locate, locating } = useGeo();
	const [selected, setSelected] = useState<PlaceCard | null>(null);
	const [route, setRoute] = useState<{ lat: number; lng: number } | null>(null);

	const centre = useMemo(
		() => ({
			lat: coords?.lat ?? places[0]?.lat ?? 3.03333,
			lng: coords?.lng ?? places[0]?.lng ?? 101.71667,
		}),
		[coords, places]
	);

	const onPinClick = useCallback((id: number) => {
		const p = places.find((x) => x.id === id);
		if (p) setSelected(p);
	}, [places]);

	return (
		<div className="fixed inset-0 top-0 bottom-[78px] md:static md:inset-auto md:bottom-auto md:z-auto md:h-[calc(100vh-4rem)] flex flex-col">
			<div className="relative flex-1 min-h-0">
				<MapView
					places={places}
					centre={centre}
					userCoords={coords}
					selectedId={selected?.id ?? null}
					route={route}
					onPinClick={onPinClick}
				/>
				<div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
					<button
						type="button"
						onClick={locate}
						aria-label="Find my location"
						className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-you-are-here active:scale-[0.97] transition-transform"
					>
						{locating ? (
							<span className="w-3 h-3 rounded-full bg-you-are-here pulse" />
						) : (
							<MapPin size={20} strokeWidth={2} />
						)}
					</button>
				</div>
				{selected && (
					<BottomSheet
						place={selected}
						from={coords ?? centre}
						routing={!!route}
						onRoute={() => setRoute({ lat: selected.lat, lng: selected.lng })}
						onClose={() => {
							setSelected(null);
							setRoute(null);
						}}
					/>
				)}
			</div>
		</div>
	);
}

function BottomSheet({
	place,
	from,
	routing,
	onRoute,
	onClose,
}: {
	place: PlaceCard;
	from: { lat: number; lng: number };
	routing: boolean;
	onRoute: () => void;
	onClose: () => void;
}) {
	const km = Math.round(
		(Math.hypot(place.lat - from.lat, place.lng - from.lng) * 111) * 10
	) / 10;
	return (
		<div className="absolute bottom-24 md:bottom-6 inset-x-3 md:inset-x-6 z-[1000] bg-surface rounded-t-[30px] rounded-b-card md:rounded-[30px] shadow-card p-4 flex flex-col gap-3 fade-up">
			<button
				type="button"
				onClick={onClose}
				aria-label="Close place details"
				className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full text-muted"
			>
				<X size={18} />
			</button>
			<div className="w-10 h-1.5 rounded-full bg-border mx-auto md:hidden" aria-hidden="true" />
			<div>
				<h2 className="text-[17px] font-semibold text-ink pr-8">{place.name}</h2>
				<p className="text-[12px] text-muted mt-0.5">
					{place.cuisine} · {formatHours(place.opening_hours) || HOURS_UNKNOWN}
				</p>
				<HalalBadge status={place.halal_status} className="mt-1.5" />
			</div>
			<div className="grid grid-cols-3 gap-2">
				<Stat icon={<Footprints size={16} />} label={`${walkMinutes(km)} min`} sub="walk (est.)" />
				<Stat icon={<Car size={16} />} label={`${driveMinutes(km)} min`} sub="drive (est.)" />
				<Stat icon={<Navigation size={16} />} label={`${km.toFixed(1)} km`} sub="distance" />
			</div>
			{!routing && (
				<button
					type="button"
					onClick={onRoute}
					className="h-11 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
				>
					<ArrowUp size={16} /> Show route
				</button>
			)}
			<div className="grid grid-cols-3 gap-2">
				<a
					href={DIRECTION_LINKS.google(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-accent text-ink text-[13px] font-semibold flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
				>
					Google
				</a>
				<a
					href={DIRECTION_LINKS.waze(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-surface border border-border text-ink text-[13px] font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					Waze
				</a>
				<a
					href={DIRECTION_LINKS.grab()}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-surface border border-border text-ink text-[13px] font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					Grab
				</a>
			</div>
			<a
				href={`/places/${place.id}`}
				className="h-11 flex items-center justify-center text-sm font-semibold text-accent-dark"
			>
				View place
			</a>
		</div>
	);
}

function Stat({
	icon,
	label,
	sub,
}: {
	icon: React.ReactNode;
	label: string;
	sub: string;
}) {
	return (
		<div className="bg-bg rounded-chip p-2.5 flex flex-col items-center gap-0.5">
			<span className="text-accent-dark">{icon}</span>
			<span className="text-[13px] font-semibold text-ink">{label}</span>
			<span className="text-[10px] text-muted-2">{sub}</span>
		</div>
	);
}
