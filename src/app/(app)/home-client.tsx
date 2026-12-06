"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Search, Sparkles, MapPin } from "lucide-react";
import Link from "next/link";
import type { PlaceCard } from "@/lib/places";
import { PlaceRow, PopularCard, PlaceCardGrid } from "@/components/place-cards";
import { priceLabel } from "@/lib/geo";
import { FoodIcon } from "@/components/food-icon";
import { CUISINE_GROUPS, cuisineGroup, placeCuisineGroup, type CuisineGroup } from "@/lib/cuisine";
import { useUserLocation } from "@/hooks/use-user-location";
import { LocationPill } from "@/components/location-pill";
import { HalalLegend } from "@/components/halal-legend";
import { distanceKm } from "@/lib/geo";
import { isOpenNow } from "@/lib/hours";

// D1: the real map on the desktop right column, loaded client-only
const MiniMap = dynamic(() => import("@/components/map-view"), {
	ssr: false,
	loading: () => <div className="h-full w-full bg-map animate-pulse" />,
});

type Filters = {
	q: string;
	group: CuisineGroup | "";
	max_price: number;
	open_now: boolean;
	jakimOnly: boolean;
	topRated: boolean;
};

export function HomeClient({
	places,
	groupCounts,
}: {
	places: PlaceCard[];
	groupCounts: Map<CuisineGroup, number>;
}) {
	const { location, tooFar, setManual } = useUserLocation();
	const [withDistances, setWithDistances] = useState<PlaceCard[]>([]);
	const loading = withDistances.length === 0;
	useEffect(() => {
		// P4: compute distances on the client after mount to avoid
		// server/client hydration mismatches
		setWithDistances(
			places.map((p) => ({
				...p,
				distance_km: distanceKm(location.lat, location.lng, p.lat, p.lng),
			}))
		);
	}, [places, location]);

	const [showCount, setShowCount] = useState(20);
	const [hoverId, setHoverId] = useState<number | null>(null);
	// R2-5: verified-only by default, never remembered between visits.
	const [showUnverified, setShowUnverified] = useState(false);
	const toggleUnverified = (v: boolean) => {
		setShowUnverified(v);
	};
	const [filters, setFilters] = useState<Filters>({
		q: "",
		group: "",
		max_price: 0,
		open_now: false,
		jakimOnly: false,
		topRated: false,
	});


	// log searches (debounced) for the admin activity totals
	const loggedRef = useRef("");
	useEffect(() => {
		const q = filters.q.trim();
		if (q.length < 3 || q === loggedRef.current) return;
		const t = setTimeout(() => {
			loggedRef.current = q;
			fetch("/api/events/search", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ query: q }),
			}).catch(() => {});
		}, 800);
		return () => clearTimeout(t);
	}, [filters.q]);

	const inGroup = useMemo(
		() =>
			withDistances.filter((p) => {
				if (!filters.group) return true;
				return placeCuisineGroup(p.name, p.cuisine) === filters.group;
			}),
		[withDistances, filters.group]
	);

	// Cuisine with no checked places: automatically fall back to its unverified
	// places (with the Unverified label) instead of an empty list. Cuisines
	// that have checked places keep the verified-only default.
	const groupHasChecked = useMemo(
		() =>
			inGroup.some(
				(p) =>
					p.halal_status === "jakim" ||
					p.halal_status === "muslim_owned" ||
					p.halal_status === "pork_free"
			),
		[inGroup]
	);
	const autoUnverified = !!filters.group && !groupHasChecked;

	const filtered = useMemo(() => {
		return inGroup.filter((p) => {
			const effectivelyUnverified =
				p.halal_status === "unverified" ||
				p.halal_status === "not_halal" ||
				(p.cert_expiry ? new Date(p.cert_expiry) < new Date() : false);
			// name/dish search always includes unverified places (with their
			// Unverified label) so a search never shows 0 for an existing place;
			// the default list without a search stays verified-only, except when
			// the chosen cuisine has no checked places at all (auto-fallback)
			if (!showUnverified && !filters.q && !autoUnverified && effectivelyUnverified) return false;
			// "Under RM10" matches real menu prices (price_min < 10);
			// unknown prices are excluded
			if (filters.max_price && !(p.price_min != null && p.price_min < filters.max_price)) return false;
			if (filters.jakimOnly && p.halal_status !== "jakim") return false;
			if (filters.topRated && p.avg_rating < 4) return false;
			if (filters.open_now && !isOpenNow(p.opening_hours)) return false;
			if (filters.q) {
				const q = filters.q.trim().toLowerCase();
				const inName = p.name.toLowerCase().includes(q);
				const inDishes = (p.dishes ?? "")
					.split(";")
					.some((d) => d.trim().toLowerCase().includes(q));
				if (!inName && !inDishes) return false;
			}
			return true;
		});
	}, [inGroup, filters, showUnverified, autoUnverified]);

	// Popular: verified places only (jakim, muslim_owned, pork_free), top rated.
	// Nearby: everything else by distance — so the two sections never repeat.
	const popular = useMemo(
		() =>
			inGroup
				.filter((p) => p.halal_status === "jakim" || p.halal_status === "muslim_owned" || p.halal_status === "pork_free")
				.sort((a, b) => b.avg_rating - a.avg_rating || a.distance_km - b.distance_km)
				.slice(0, 6),
		[inGroup]
	);

	const nearbyAll = useMemo(
		() => {
			const popularIds = new Set(popular.map((p) => p.id));
			return [...filtered]
				.filter((p) => !popularIds.has(p.id))
				.sort((a, b) => a.distance_km - b.distance_km);
		},
		[filtered, popular]
	);
	const nearby = nearbyAll.slice(0, showCount);

	// tailored empty message for the quick filters
	const emptyNote = filters.jakimOnly
		? "No JAKIM-checked places yet."
		: filters.topRated
			? "No reviews yet. Be the first to review a place."
			: filters.max_price === 1
				? "No places with a known price under RM10 yet. Prices come from menus and reviews."
				: filters.open_now
					? "No places are open right now."
						: filters.group
							? `No more checked ${filters.group} places — checked ones are under Popular.`
						: undefined;

	if (loading) {
		return (
			<div className="flex flex-col gap-6 px-5 md:px-[4%] max-w-[1280px] w-full mx-auto">
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<div key={i} className="bg-surface rounded-card shadow-soft h-24 animate-pulse" />
				))}
			</div>
		);
	}

	// R2-1: far from every place -> the coverage empty state, not a 2600 km list.
	if (tooFar) {
		return (
			<div className="flex flex-col gap-6 px-5 md:px-[4%] max-w-[720px] w-full mx-auto">
				<header className="flex flex-col gap-3 fade-up">
					<div className="md:hidden flex items-center justify-between">
						<LocationPill />
					</div>
					<h1 className="text-[28px] leading-[1.2] font-bold tracking-tight text-ink">
						No halal places near {location.label} yet
					</h1>
				</header>
				<div className="bg-surface rounded-card shadow-card p-8 flex flex-col gap-5 items-center text-center">
					<FoodIcon name="plate" cuisine="" size={72} className="shadow-soft" />
					<p className="text-[14px] text-muted">
						MakanMana currently covers <strong className="text-ink">Seri Kembangan, Selangor</strong>.
						More areas are coming. You can add places near you.
					</p>
					<div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
						<button
							type="button"
							onClick={() => setManual(3.03333, 101.71667, "Seri Kembangan")}
							className="h-12 px-6 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
						>
							Explore Seri Kembangan
						</button>
						<Link
							href="/add"
							className="h-12 px-6 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
						>
							Add a place near me
						</Link>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="md:grid md:grid-cols-[1fr_360px] md:gap-8 flex flex-col gap-6 px-5 md:px-[4%] max-w-[1280px] w-full mx-auto">
			{/* LEFT column (full width on phone): hero → search → quick filters
			    → Cuisines → Popular → Nearby → Show more → unverified switch.
			    On laptop the location pill lives in the top bar, not here. */}
			<div className="flex flex-col gap-6 min-w-0">
				<header className="flex flex-col gap-3 fade-up">
					{/* laptop hero card (Web.dc.html); on phone it becomes the plain heading */}
					<div className="hidden md:flex bg-accent rounded-card shadow-glow p-6 items-center justify-between gap-4">
						<div>
							<h1 className="text-[26px] font-bold text-ink leading-tight">
								Let&apos;s find halal food <span className="text-ink/70">nearby</span>
							</h1>
							<p className="text-[13px] text-ink/80 mt-1">
								Every place shows why it&apos;s halal. Ask in plain words.
							</p>
						</div>
						<Link
							href="/ask"
							className="h-12 px-5 rounded-btn bg-ink text-white text-sm font-semibold flex items-center gap-2 shrink-0 active:scale-[0.97] transition-transform"
						>
							<Sparkles size={16} /> Ask MakanMana AI
						</Link>
					</div>
					<div className="md:hidden flex items-center justify-between">
						<LocationPill />
					</div>
					<h1 className="md:hidden text-[28px] leading-[1.2] font-bold tracking-tight text-ink">
						Let&apos;s find
						<br />
						halal food <span className="text-accent-dark">nearby</span>
					</h1>
				</header>

			<div className="flex gap-2 fade-up">
				<div className="flex-1 flex items-center gap-2 bg-surface rounded-[16px] shadow-soft h-[52px] px-4">
					<Search size={18} className="text-muted-2 shrink-0" />
					<input
						value={filters.q}
						onChange={(e) => setFilters({ ...filters, q: e.target.value })}
						placeholder="Search by name or dish"
						aria-label="Search places by name"
						className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-muted-2"
					/>
				</div>
				<Link
					href="/ask"
					aria-label="Ask MakanMana AI"
					className="w-[52px] h-[52px] rounded-[16px] bg-accent text-ink flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
				>
					<Sparkles size={20} strokeWidth={2} />
				</Link>
			</div>

			<div className="flex flex-wrap gap-2 fade-up">
				<button
					type="button"
					onClick={() => setFilters({ ...filters, open_now: !filters.open_now })}
					aria-pressed={filters.open_now}
					className={`h-10 px-4 rounded-chip text-[13px] font-semibold ${
						filters.open_now
							? "bg-accent text-ink shadow-glow"
							: "bg-accent-light text-ink"
					}`}
				>
					Open now
				</button>
				<button
					type="button"
					onClick={() =>
						setFilters({ ...filters, max_price: filters.max_price === 1 ? 0 : 1 })
					}
					aria-pressed={filters.max_price === 1}
					className={`h-10 px-4 rounded-chip text-[13px] font-semibold ${
						filters.max_price === 1
							? "bg-accent text-ink shadow-glow"
							: "bg-accent-light text-ink"
					}`}
				>
					Under RM10
				</button>
				<button
					type="button"
					onClick={() =>
						setFilters({
							...filters,
							jakimOnly: !filters.jakimOnly,
						})
					}
					aria-pressed={filters.jakimOnly}
					className={`h-10 px-4 rounded-chip text-[13px] font-semibold ${
						filters.jakimOnly
							? "bg-accent text-ink shadow-glow"
							: "bg-accent-light text-ink"
					}`}
				>
					JAKIM only
				</button>
				<button
					type="button"
					onClick={() => setFilters({ ...filters, topRated: !filters.topRated })}
					aria-pressed={filters.topRated}
					className={`h-10 px-4 rounded-chip text-[13px] font-semibold ${
						filters.topRated
							? "bg-accent text-ink shadow-glow"
							: "bg-accent-light text-ink"
					}`}
				>
					Top rated
				</button>
				{(filters.q || filters.group || filters.max_price || filters.open_now || filters.jakimOnly || filters.topRated) && (
					<button
						type="button"
						onClick={() =>
							setFilters({
								q: "",
								group: "",
								max_price: 0,
								open_now: false,
								jakimOnly: false,
								topRated: false,
							})
						}
						className="h-10 px-4 rounded-chip bg-surface border border-border text-muted text-[13px] font-semibold"
					>
						Clear
					</button>
				)}
			</div>

			<section className="flex flex-col gap-4">
				<h2 className="text-[18px] font-semibold text-ink">Cuisines</h2>
				<div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
					<Chip
						active={filters.group === ""}
						onClick={() => setFilters({ ...filters, group: "" })}
					>
						<FoodIcon name="all" cuisine="" size={16} />
						All
					</Chip>
					{CUISINE_GROUPS.filter((g) => (groupCounts.get(g) ?? 0) > 0).map((g) => (
						<Chip
							key={g}
							active={filters.group === g}
							onClick={() =>
								setFilters({ ...filters, group: filters.group === g ? "" : g })
							}
						>
							<FoodIcon name={g} cuisine={g} size={16} />
							{g}
						</Chip>
					))}
				</div>
			</section>

			{filters.q && (
				<section className="flex flex-col gap-4">
					<h2 className="text-[17px] font-semibold text-ink">
						Search results ({filtered.length})
					</h2>
					<PlaceList places={filtered} emptyNote={emptyNote} showUnverified={showUnverified} onShowUnverified={() => setShowUnverified(true)} onHover={setHoverId} />
				</section>
			)}

			{!filters.q && (
				<>
					{popular.length > 0 && (
						<section className="flex flex-col gap-4">
							<h2 className="text-[18px] font-semibold text-ink">Popular near you</h2>
							{/* phone: horizontal scroll; laptop: 4-column grid (Web.dc.html) */}
							<div className="md:hidden flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
								{popular.map((p) => (
									<PopularCard key={p.id} place={p} />
								))}
							</div>
							<div className="hidden md:grid grid-cols-4 gap-4">
								{popular.slice(0, 4).map((p) => (
									<PopularCard key={p.id} place={p} />
								))}
							</div>
						</section>
					)}

					<section className="flex flex-col gap-4">
						<div className="flex items-center justify-between gap-3 flex-wrap">
							<h2 className="text-[18px] font-semibold text-ink">
								Nearby · {nearbyAll.length} place{nearbyAll.length === 1 ? "" : "s"}
							</h2>
						</div>
						{autoUnverified && !showUnverified ? (
							<p className="text-[12px] text-muted">
								No checked {filters.group} places yet. These are not halal-checked. Please confirm before eating.
							</p>
						) : !showUnverified ? (
							<p className="text-[12px] text-muted">
								Showing checked places only. Unverified places are hidden.
							</p>
						) : null}
						<PlaceList places={nearby} emptyNote={emptyNote} showUnverified={showUnverified} onShowUnverified={() => setShowUnverified(true)} onHover={setHoverId} />
						{showCount < nearbyAll.length && (
							<button
								type="button"
								onClick={() => setShowCount((n) => n + 20)}
								className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold active:scale-[0.97] transition-transform"
							>
								Show more ({nearbyAll.length - showCount} left)
							</button>
						)}
						<ToggleSwitch
							checked={showUnverified}
							onChange={toggleUnverified}
							label="Show unverified places"
						/>
						<div className="md:hidden">
							<HalalLegend collapsible />
						</div>
					</section>
				</>
			)}
			</div>
			{/* RIGHT column (laptop): the real map + Open full map + halal legend, sticky */}
			<aside className="hidden md:block sticky top-20 self-start">
				<div className="relative h-[calc(100vh-112px)] min-h-[420px] rounded-card overflow-hidden border border-border bg-map shadow-sm">
					<MiniMap
						places={nearbyAll.length ? nearby : filtered}
						centre={location}
						userCoords={location}
						selectedId={hoverId}
						focusId={null}
						focusIds={[]}
						route={null}
						mapLabel={`Map of halal places near ${location.label}`}
						onPinClick={(id) =>
							document.getElementById(`place-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
						}
					/>
					<Link
						href="/map"
						className="absolute top-3 right-3 z-[500] rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink shadow"
					>
						Open full map
					</Link>
				</div>
				<div className="mt-4">
					<HalalLegend />
				</div>
			</aside>
		</div>
	);
}

function PlaceList({
	places,
	emptyNote,
	onShowUnverified,
	showUnverified,
	onHover,
}: {
	places: PlaceCard[];
	emptyNote?: string;
	onShowUnverified?: () => void;
	showUnverified?: boolean;
	onHover?: (id: number | null) => void;
}) {
	if (places.length === 0) {
		return (
			<div className="bg-surface rounded-card shadow-card p-8 text-center flex flex-col gap-4 items-center">
				<p className="text-muted text-sm">{emptyNote ?? "No matching places yet. Try removing a filter."}</p>
				{onShowUnverified && !showUnverified && (
					<button
						type="button"
						onClick={onShowUnverified}
						className="h-11 px-5 rounded-btn bg-accent-light text-ink text-[13px] font-semibold active:scale-[0.97] transition-transform"
					>
						Show unverified places
					</button>
				)}
			</div>
		);
	}
	return (
		<>
			<div className="md:hidden flex flex-col gap-3">
				{places.map((p) => (
					<PlaceRow key={p.id} place={p} />
				))}
			</div>
			<div className="hidden md:grid grid-cols-3 gap-4">
				{places.map((p) => (
					<div
						key={p.id}
						id={`place-${p.id}`}
						onMouseEnter={() => onHover?.(p.id)}
						onMouseLeave={() => onHover?.(null)}
					>
						<PlaceCardGrid place={p} />
					</div>
				))}
			</div>
		</>
	);
}

function Chip({
	active,
	onClick,
	children,
}: {
	active: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={active}
			className={`h-11 px-4 rounded-chip text-[13px] font-medium flex items-center gap-2 shrink-0 ${
				active ? "bg-accent text-ink" : "bg-surface border border-border text-ink"
			}`}
		>
			{children}
		</button>
	);
}

// R2-8: a real 44px toggle row instead of a 13px checkbox.
export function ToggleSwitch({
	checked,
	onChange,
	label,
}: {
	checked: boolean;
	onChange: (v: boolean) => void;
	label: string;
}) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			onClick={() => onChange(!checked)}
			className="flex items-center justify-between gap-3 w-full min-h-[44px] py-2 text-left"
		>
			<span className="text-[14px] font-medium text-ink">{label}</span>
			<span
				className={`relative w-[48px] h-[28px] rounded-full shrink-0 transition-colors ${
					checked ? "bg-accent" : "bg-border"
				}`}
			>
				<span
					className={`absolute top-[2px] w-[24px] h-[24px] rounded-full bg-white shadow transition-all ${
						checked ? "left-[22px]" : "left-[2px]"
					}`}
				/>
			</span>
		</button>
	);
}
