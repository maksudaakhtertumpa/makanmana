import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HalalBadge, OpenNow, Rating } from "@/components/badges";
import { FoodIcon } from "@/components/food-icon";
import { priceLabel, priceText } from "@/lib/geo";
import { placeCuisineGroup } from "@/lib/cuisine";
import type { PlaceCard as PlaceCardType } from "@/lib/places";

export function PlaceCardGrid({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="block bg-surface rounded-card shadow-card p-6 pt-3 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<FoodIcon name={place.name} cuisine={place.cuisine} size={28} className="-mt-2 mb-2" />
			<h3 className="text-[15px] font-bold text-ink leading-tight break-words line-clamp-2">{place.name}</h3>
			<p className="text-[12px] text-muted mt-0.5">
				{place.cuisine ? placeCuisineGroup(place.name, place.cuisine) : ""}
				{place.distance_km <= 30 ? ` · ${place.distance_km.toFixed(1)} km` : ""}
			</p>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<HalalBadge status={place.halal_status} className="mt-2" />
			{priceText(place) && (
				<p className="text-[13px] text-ink font-bold mt-2">
					<span className="text-[10px] text-accent-dark">RM</span>{" "}
					{priceText(place).replace("RM ", "")}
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
			<FoodIcon name={place.name} cuisine={place.cuisine} size={28} className="shrink-0" />
			<div className="min-w-0 flex-1">
				<h3 className="text-[15px] font-bold text-ink line-clamp-2">{place.name}</h3>
				<p className="text-[12px] text-muted mt-0.5 line-clamp-2">
					{placeCuisineGroup(place.name, place.cuisine)}
					{place.distance_km <= 30 ? ` · ${place.distance_km.toFixed(1)} km` : ""}
					{priceText(place) ? ` · ${priceText(place)}` : ""}
				</p>
				<div className="mt-1.5 flex items-center gap-2 flex-wrap">
					<HalalBadge status={place.halal_status} />
					<OpenNow hours={place.opening_hours} />
				</div>
				{place.halal_status === "unverified" && (
					<p className="text-[11px] text-muted mt-1">
						Not checked yet. Please confirm before eating.
					</p>
				)}
			</div>
			<ChevronRight size={20} className="text-nav-inactive shrink-0" />
		</Link>
	);
}

export function PopularCard({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="w-[164px] shrink-0 bg-surface rounded-card shadow-card p-4 pt-5 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<FoodIcon name={place.name} cuisine={place.cuisine} size={28} className="mb-2" />
			<h3 className="text-[14px] font-bold text-ink leading-tight line-clamp-2 break-words w-full">
				{place.name}
			</h3>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<HalalBadge status={place.halal_status} className="mt-2" />
			<p className="text-[11px] text-muted mt-1.5">
				{place.distance_km <= 30 ? `${place.distance_km.toFixed(1)} km` : "Far from you"}
			</p>
		</Link>
	);
}
