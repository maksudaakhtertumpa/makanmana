"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPin, Navigation, Footprints, Car, ArrowUp, X } from "lucide-react";
import { useGeo } from "@/hooks/use-geo";
import type { PlaceCard } from "@/lib/places";
import { HalalBadge } from "@/components/badges";
import { FoodIcon } from "@/components/food-icon";
import { walkMinutes, driveMinutes, distanceKm, DIRECTION_LINKS } from "@/lib/geo";
import { cuisineGroup } from "@/lib/cuisine";
import { formatHours, isOpenNow } from "@/lib/hours";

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
	const router = useRouter();
	const sp = useSearchParams();
	const { coords, locate, locating } = useGeo();
	const [selected, setSelected] = useState<PlaceCard | null>(null);
	const [route, setRoute] = useState<{ lat: number; lng: number } | null>(null);

	const focusId = sp.get("place") ? Number(sp.get("place")) : null;
	const idsParam = sp.get("ids")?.split(",").map(Number).filter(Boolean) ?? [];

	// focus place: from the URL on load (and when it changes), select it
	useEffect(() => {
		if (focusId == null) return;
		const p = places.find((x) => x.id === focusId);
		if (p) setSelected(p);
	}, [focusId, places]);

	// multi-place fit: nothing to select, MapView fits bounds via ids prop
	// (pass idsParam through; effect above handles only the single-place case)

	const centre = useMemo(
		() => ({
			lat: coords?.lat ?? places[0]?.lat ?? 3.03333,
			lng: coords?.lng ?? places[0]?.lng ?? 101.71667,
		}),
		[coords, places]
	);

	const onPinClick = useCallback(
		(id: number) => {
			const p = places.find((x) => x.id === id);
			if (p) {
				setSelected(p);
				router.replace(`/map?place=${id}`, { scroll: false });
			}
		},
		[places, router]
	);

	const closeSheet = useCallback(() => {
		setSelected(null);
		setRoute(null);
		router.replace("/map", { scroll: false });
	}, [router]);

	return (
		<div className="fixed inset-0 top-0 bottom-[78px] md:static md:inset-auto md:bottom-auto md:z-auto md:h-[calc(100vh-4rem)] flex flex-col">
			<div className="relative flex-1 min-h-0">
				<MapView
					places={places}
					centre={centre}
					userCoords={coords}
					selectedId={selected?.id ?? null}
					focusId={focusId}
					focusIds={idsParam}
					route={route ?? (selected && coords ? { lat: selected.lat, lng: selected.lng } : null)}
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
						onClose={closeSheet}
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
	const km = distanceKm(from.lat, from.lng, place.lat, place.lng);
	const openLabel = isOpenNow(place.opening_hours)
		? "Open now"
		: place.opening_hours
			? `Open ${formatHours(place.opening_hours)}`
			: null;
	const meta = [cuisineGroup(place.cuisine), openLabel].filter(Boolean).join(" · ");
	return (
		<div className="absolute bottom-24 md:bottom-4 md:right-4 md:left-auto inset-x-3 md:inset-x-auto md:w-[380px] z-[1000] bg-surface rounded-t-[30px] rounded-b-card md:rounded-card shadow-card p-4 flex flex-col gap-3 fade-up max-h-[46%] md:max-h-none overflow-y-auto">
			<button
				type="button"
				onClick={onClose}
				aria-label="Close place details"
				className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full text-muted"
			>
				<X size={18} />
			</button>
			<div className="w-10 h-1.5 rounded-full bg-border mx-auto md:hidden" aria-hidden="true" />
			<div className="flex items-start gap-3 pr-8">
				<FoodIcon name={place.name} cuisine={place.cuisine} size={24} className="shrink-0" />
				<div className="min-w-0">
					<h2 className="text-[17px] font-semibold text-ink truncate">{place.name}</h2>
					<p className="text-[12px] text-muted mt-0.5">{meta}</p>
					{place.address && (
						<p className="text-[11px] text-muted-2 truncate">{place.address}</p>
					)}
					<HalalBadge status={place.halal_status} className="mt-1.5" />
					{place.halal_status === "unverified" && (
						<p className="text-[11px] text-muted mt-1">
							Not checked yet. Please confirm before eating.
						</p>
					)}
				</div>
			</div>
			{km > 0 && (
				<div className="grid grid-cols-3 gap-2">
					<Stat icon={<Footprints size={16} />} label={`${walkMinutes(km)} min`} sub="walk (est.)" />
					<Stat icon={<Car size={16} />} label={`${driveMinutes(km)} min`} sub="drive (est.)" />
					<Stat icon={<Navigation size={16} />} label={`${km.toFixed(1)} km`} sub="distance" />
				</div>
			)}
			{!routing && (
				<button
					type="button"
					onClick={onRoute}
					className="h-11 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
				>
					<ArrowUp size={16} /> Show route
				</button>
			)}
			<div className="grid grid-cols-2 gap-2">
				<a
					href={DIRECTION_LINKS.google(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-accent text-ink text-[13px] font-semibold flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
				>
					Google Maps
				</a>
				<a
					href={DIRECTION_LINKS.waze(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-surface border border-border text-ink text-[13px] font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					Waze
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
