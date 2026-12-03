"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HalalBadge } from "@/components/badges";
import { Plate } from "@/components/plate";
import { priceLabel } from "@/lib/geo";

export type ChatPlace = {
	id: number;
	name: string;
	photo_url: string | null;
	distance_km: number;
	price: string;
	halal_status: string;
	open_now: boolean;
	cuisine: string;
};

export function ChatPlaceCard({ place }: { place: ChatPlace }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="bg-surface rounded-card shadow-card p-3 flex items-center gap-3 fade-up active:scale-[0.97] transition-transform"
		>
			<div className="w-14 h-14 rounded-full overflow-hidden shadow-soft shrink-0">
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={56} />
			</div>
			<div className="min-w-0 flex-1">
				<h3 className="text-[14px] font-semibold text-ink truncate">{place.name}</h3>
				<p className="text-[11px] text-muted">
					{place.distance_km.toFixed(1)} km
					{place.price ? ` · ${place.price}` : ""}
					{place.open_now ? " · Open now" : ""}
				</p>
				<HalalBadge status={place.halal_status} className="mt-1" />
			</div>
			<ChevronRight size={18} className="text-nav-inactive shrink-0" />
		</Link>
	);
}

export function TypingDots() {
	return (
		<div className="flex items-center gap-1.5 bg-surface rounded-card shadow-soft px-4 py-3 w-fit">
			<span className="typing-dot" />
			<span className="typing-dot" />
			<span className="typing-dot" />
		</div>
	);
}
