"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { Search, Sparkles, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import type { PlaceCard } from "@/lib/places";
import { PlaceRow, PopularCard, PlaceCardGrid } from "@/components/place-cards";
import { priceLabel } from "@/lib/geo";
import { Plate } from "@/components/plate";

type Filters = {
	q: string;
	cuisine: string;
	max_price: number;
	open_now: boolean;
};

export function HomeClient({
	places,
	cuisines,
}: {
	places: PlaceCard[];
	cuisines: string[];
}) {
	const [filters, setFilters] = useState<Filters>({
		q: "",
		cuisine: "",
		max_price: 0,
		open_now: false,
	});

	const [searchOpen, setSearchOpen] = useState(false);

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

	const filtered = useMemo(() => {
		const q = filters.q.trim().toLowerCase();
		return places.filter((p) => {
			if (filters.cuisine && p.cuisine !== filters.cuisine) return false;
			if (filters.max_price && p.price_level > filters.max_price) return false;
			if (q) {
				// match the place name or any of its dish names (dishes: "a; b; c")
				const inName = p.name.toLowerCase().includes(q);
				const inDishes = (p.dishes ?? "")
					.split(";")
					.some((d) => d.trim().toLowerCase().includes(q));
				if (!inName && !inDishes) return false;
			}
			return true;
		});
	}, [places, filters]);

	const popular = useMemo(
		() => [...places].sort((a, b) => b.avg_rating - a.avg_rating).slice(0, 6),
		[places]
	);

	const nearby = filtered.slice(0, 10);

	return (
		<div className="flex flex-col gap-5 px-5 md:px-[4%] max-w-[1280px] w-full mx-auto">
			<header className="flex flex-col gap-2 fade-up">
				<p className="text-[12px] text-muted">Seri Kembangan, Selangor</p>
				<h1 className="text-[26px] font-bold text-ink">Makan mana today?</h1>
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
				<button
					type="button"
					aria-label="Filters"
					aria-expanded={searchOpen}
					onClick={() => setSearchOpen(!searchOpen)}
					className="w-[52px] h-[52px] rounded-[16px] bg-surface border border-border text-ink flex items-center justify-center active:scale-[0.97] transition-transform"
				>
					<SlidersHorizontal size={20} strokeWidth={2} />
				</button>
			</div>

			{searchOpen && (
				<div className="flex flex-wrap gap-2 fade-up">
					{[1, 2, 3].map((lvl) => (
						<button
							key={lvl}
							type="button"
							onClick={() =>
								setFilters({ ...filters, max_price: filters.max_price === lvl ? 0 : lvl })
							}
							aria-pressed={filters.max_price === lvl}
							className={`h-11 px-4 rounded-chip text-[13px] font-medium ${
								filters.max_price === lvl
									? "bg-accent text-ink"
									: "bg-surface border border-border text-ink"
							}`}
						>
							{priceLabel(lvl)}
						</button>
					))}
					<button
						type="button"
						onClick={() => setFilters({ ...filters, open_now: !filters.open_now })}
						aria-pressed={filters.open_now}
						className={`h-11 px-4 rounded-chip text-[13px] font-medium ${
							filters.open_now ? "bg-accent text-ink" : "bg-surface border border-border text-ink"
						}`}
					>
						Open now
					</button>
				</div>
			)}

			<section className="flex flex-col gap-3">
				<h2 className="text-[17px] font-semibold text-ink">Cuisines</h2>
				<div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
					<Chip
						active={filters.cuisine === ""}
						onClick={() => setFilters({ ...filters, cuisine: "" })}
					>
						<Plate name="all" cuisine="" size={22} />
						All
					</Chip>
					{cuisines.map((c) => (
						<Chip
							key={c}
							active={filters.cuisine === c}
							onClick={() =>
								setFilters({ ...filters, cuisine: filters.cuisine === c ? "" : c })
							}
						>
							<Plate name={c} cuisine={c} size={22} />
							{c}
						</Chip>
					))}
				</div>
			</section>

			{filters.q && (
				<section className="flex flex-col gap-3">
					<h2 className="text-[17px] font-semibold text-ink">
						Search results ({filtered.length})
					</h2>
					<PlaceList places={filtered} />
				</section>
			)}

			{!filters.q && (
				<>
					{popular.length > 0 && (
						<section className="flex flex-col gap-3">
							<h2 className="text-[17px] font-semibold text-ink">Popular near you</h2>
							<div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
								{popular.map((p) => (
									<PopularCard key={p.id} place={p} />
								))}
							</div>
						</section>
					)}

					<section className="flex flex-col gap-3">
						<h2 className="text-[17px] font-semibold text-ink">Nearby</h2>
						<PlaceList places={nearby} />
					</section>
				</>
			)}
		</div>
	);
}

function PlaceList({ places }: { places: PlaceCard[] }) {
	if (places.length === 0) {
		return (
			<div className="bg-surface rounded-card shadow-card p-8 text-center">
				<p className="text-muted text-sm">No matching places yet. Try removing a filter.</p>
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
			<div className="hidden md:grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
				{places.map((p) => (
					<PlaceCardGrid key={p.id} place={p} />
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
