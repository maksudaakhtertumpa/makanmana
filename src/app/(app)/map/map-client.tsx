"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPin, Navigation, Footprints, Car, ArrowUp, X, ChevronLeft, Search } from "lucide-react";
import { useUserLocation } from "@/hooks/use-user-location";
import type { PlaceCard } from "@/lib/places";
import { HalalBadge } from "@/components/badges";
import { FoodIcon } from "@/components/food-icon";
import { walkMinutes, driveMinutes, distanceKm, DIRECTION_LINKS, openGrab } from "@/lib/geo";
import { placeCuisineGroup, cap } from "@/lib/cuisine";
import { formatHours, isOpenNow } from "@/lib/hours";
import { PlaceRow } from "@/components/place-cards";
import { ToggleSwitch } from "@/app/(app)/home-client";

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
	const { location, locateAsync, locating, tooFar, setManual } = useUserLocation();
	const [selected, setSelected] = useState<PlaceCard | null>(null);
	const [route, setRoute] = useState<{ lat: number; lng: number } | null>(null);
	const [query, setQuery] = useState("");
	const [visibleIds, setVisibleIds] = useState<number[] | null>(null);
	// R2-8: same verified-only default as Home, component state only
	const [showUnverified, setShowUnverified] = useState(false);

	const focusId = sp.get("place") ? Number(sp.get("place")) : null;
	const idsParam = sp.get("ids")?.split(",").map(Number).filter(Boolean) ?? [];

	// focus place: from the URL on load (and when it changes), select it
	useEffect(() => {
		if (focusId == null) return;
		const p = places.find((x) => x.id === focusId);
		if (p) setSelected(p);
	}, [focusId, places]);

	// R2-1: one source of truth — the location context, never a pin position
	const centre = useMemo(
		() => ({ lat: location.lat, lng: location.lng }),
		[location]
	);

	// on-map search: filter markers by name or dish; unverified hidden by default
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return places.filter((p) => {
			if (
				!showUnverified &&
				!["jakim", "muslim_owned", "pork_free"].includes(p.halal_status)
			)
				return false;
			if (!q) return true;
			return (
				p.name.toLowerCase().includes(q) ||
				(p.dishes ?? "").toLowerCase().includes(q)
			);
		});
	}, [places, query, showUnverified]);

	const onVisibleChange = useCallback(
		(ids: number[]) => setVisibleIds(ids),
		[]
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

	// tablet/laptop list: places in the current view (or all before the
	// first moveend report arrives)
	const listPlaces = useMemo(() => {
		if (visibleIds == null) return filtered;
		const inView = new Set(visibleIds);
		return filtered.filter((p) => inView.has(p.id));
	}, [filtered, visibleIds]);

	return (
		<div className="fixed inset-0 top-0 bottom-[78px] md:static md:inset-auto md:bottom-auto md:z-auto md:h-[calc(100vh-4rem)] flex">
			{/* tablet/laptop: list of places in the current view */}
			<aside className="hidden md:flex flex-col w-[340px] h-full bg-bg border-r border-border overflow-y-auto p-4 gap-2">
				<h2 className="text-[14px] font-semibold text-ink px-1">
					Places in view · {listPlaces.length}
				</h2>
				<div className="px-1 border-b border-border pb-2">
					<ToggleSwitch
						checked={showUnverified}
						onChange={setShowUnverified}
						label="Show unverified places"
					/>
				</div>
				{listPlaces.map((p) => (
					<PlaceRow key={p.id} place={p} />
				))}
				{listPlaces.length === 0 && (
					<p className="text-[12px] text-muted px-1 py-4">
						No places in this part of the map. Pan around or zoom out.
					</p>
				)}
			</aside>

			<div className="relative flex-1 min-h-0">
				<MapView
					places={filtered}
					centre={centre}
					mapLabel={`Map of halal places near ${location.label}`}
					userCoords={centre}
					selectedId={selected?.id ?? null}
					focusId={focusId}
					focusIds={idsParam}
					route={route ?? (selected ? { lat: selected.lat, lng: selected.lng } : null)}
					onPinClick={onPinClick}
					onVisibleChange={onVisibleChange}
				/>

				{/* top bar over the map (phone): back, search, locate */}
				<div className="md:hidden absolute top-3 inset-x-3 z-[500] flex gap-2">
					<button
						type="button"
						onClick={() => router.back()}
						aria-label="Back"
						className="w-12 h-12 rounded-btn bg-surface shadow-soft flex items-center justify-center text-ink shrink-0 active:scale-[0.97] transition-transform"
					>
						<ChevronLeft size={20} />
					</button>
					<div className="flex-1 min-w-0 flex items-center gap-2 bg-surface rounded-btn shadow-soft h-12 px-4">
						<Search size={16} className="text-muted-2 shrink-0" />
						<input
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="Search on map"
							aria-label="Search places on the map"
							className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-muted-2"
						/>
						{query && (
							<button type="button" onClick={() => setQuery("")} aria-label="Clear search">
								<X size={14} className="text-muted-2" />
							</button>
						)}
					</div>
				</div>

				<div className="absolute top-4 right-4 md:top-16 flex flex-col gap-2 z-[500]">
					<button
						type="button"
						onClick={async () => {
							const l = await locateAsync();
							if (l) {
								setSelected(null);
								router.replace("/map", { scroll: false });
							}
						}}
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
						from={centre}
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
	const meta = [cap(placeCuisineGroup(place.name, place.cuisine)), openLabel].filter(Boolean).join(" · ");
	return (
		<div className="absolute inset-x-3 md:inset-x-auto md:right-4 md:top-4 md:bottom-auto md:w-[380px] z-[1000] bg-surface rounded-t-[30px] rounded-b-card md:rounded-card shadow-card p-4 flex flex-col gap-3 fade-up" style={{ bottom: "calc(78px + env(safe-area-inset-bottom) + 12px)" }}>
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
			{km > 0 && km <= 30 ? (
				<div className="grid grid-cols-3 gap-2">
					<Stat icon={<Footprints size={16} />} label={`${walkMinutes(km)} min`} sub="walk (est.)" />
					<Stat icon={<Car size={16} />} label={`${driveMinutes(km)} min`} sub="drive (est.)" />
					<Stat icon={<Navigation size={16} />} label={`${km.toFixed(1)} km`} sub="distance" />
				</div>
			) : (
				<p className="text-[12px] text-muted text-center">You&apos;re far from here</p>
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
			<div className="grid grid-cols-3 gap-2">
				<a
					href={DIRECTION_LINKS.google(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-accent text-ink text-[12px] font-semibold flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
				>
					Google Maps
				</a>
				<a
					href={DIRECTION_LINKS.waze(place.lat, place.lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-11 rounded-btn bg-surface border border-border text-ink text-[12px] font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					Waze
				</a>
				<button
					type="button"
					onClick={() => openGrab(place.lat, place.lng)}
					className="h-11 rounded-btn bg-surface border border-border text-ink text-[12px] font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					Grab (app)
				</button>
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
