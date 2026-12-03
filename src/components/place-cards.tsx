import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HalalBadge, OpenNow, Rating } from "@/components/badges";
import { Plate } from "@/components/plate";
import { priceLabel } from "@/lib/geo";
import { cuisineGroup, GROUP_BG } from "@/lib/cuisine";
import type { PlaceCard as PlaceCardType } from "@/lib/places";

function groupBg(cuisine: string): string {
	return GROUP_BG[cuisineGroup(cuisine)];
}

export function PlaceCardGrid({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="block bg-surface rounded-card shadow-card p-6 pt-3 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<div
				className="w-20 h-20 rounded-full flex items-center justify-center -mt-2 mb-2"
				style={{ background: groupBg(place.cuisine) }}
			>
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={68} />
			</div>
			<h3 className="text-[15px] font-bold text-ink leading-tight break-words">{place.name}</h3>
			<p className="text-[12px] text-muted mt-0.5">
				{place.cuisine ? `${cuisineGroup(place.cuisine)} · ` : ""}
				{place.distance_km.toFixed(1)} km
			</p>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<HalalBadge status={place.halal_status} className="mt-2" />
			{priceLabel(place.price_level) && (
				<p className="text-[13px] text-ink font-bold mt-2">
					<span className="text-[10px] text-accent-dark">RM</span>{" "}
					{priceLabel(place.price_level).replace("RM ", "")}
				</p>
			)}
			<OpenNow hours={place.opening_hours} className="mt-1" />
		</Link>
	);
}

export function PlaceRow({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="bg-surface rounded-card shadow-card p-4 flex items-center gap-3.5 fade-up active:scale-[0.97] transition-transform"
		>
			<div
				className="w-[60px] h-[60px] rounded-full flex items-center justify-center shrink-0"
				style={{ background: groupBg(place.cuisine) }}
			>
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={48} />
			</div>
			<div className="min-w-0 flex-1">
				<h3 className="text-[15px] font-bold text-ink truncate">{place.name}</h3>
				<p className="text-[12px] text-muted mt-0.5 truncate">
					{cuisineGroup(place.cuisine)} · {place.distance_km.toFixed(1)} km
					{priceLabel(place.price_level) ? ` · ${priceLabel(place.price_level)}` : ""}
				</p>
				<div className="mt-1.5 flex items-center gap-2 flex-wrap">
					<HalalBadge status={place.halal_status} />
					<OpenNow hours={place.opening_hours} />
				</div>
			</div>
			<ChevronRight size={20} className="text-nav-inactive shrink-0" />
		</Link>
	);
}

export function PopularCard({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="w-[164px] shrink-0 bg-surface rounded-card shadow-card p-4 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<div
				className="w-[76px] h-[76px] rounded-full flex items-center justify-center -mt-8 mb-2 ring-4 ring-surface float"
				style={{ background: groupBg(place.cuisine) }}
			>
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={62} />
			</div>
			<h3 className="text-[14px] font-bold text-ink leading-tight line-clamp-2 break-words w-full">
				{place.name}
			</h3>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<HalalBadge status={place.halal_status} className="mt-2" />
			<p className="text-[11px] text-muted mt-1.5">{place.distance_km.toFixed(1)} km</p>
		</Link>
	);
}
