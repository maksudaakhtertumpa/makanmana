import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HalalBadge, OpenNow, Rating } from "@/components/badges";
import { Plate } from "@/components/plate";
import { priceLabel } from "@/lib/geo";
import type { PlaceCard as PlaceCardType } from "@/lib/places";

export function PlaceCardGrid({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="block bg-surface rounded-card shadow-card p-5 pt-2 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<div className="-mt-2 w-20 h-20 rounded-full overflow-hidden shadow-soft -mt-2 mb-2">
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={80} />
			</div>
			<h3 className="text-[15px] font-semibold text-ink leading-tight break-words">{place.name}</h3>
			<p className="text-[12px] text-muted mt-0.5">
				{place.cuisine} · {place.distance_km.toFixed(1)} km
			</p>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<div className="mt-2 flex items-center gap-2">
				<HalalBadge status={place.halal_status} />
			</div>
			{priceLabel(place.price_level) && (
				<p className="text-[12px] text-accent-dark font-semibold mt-2">{priceLabel(place.price_level)}</p>
			)}
			<OpenNow hours={place.opening_hours} className="mt-1" />
		</Link>
	);
}

export function PlaceRow({ place }: { place: PlaceCardType }) {
	return (
		<Link
			href={`/places/${place.id}`}
			className="bg-surface rounded-card shadow-card p-4 flex items-center gap-3 fade-up active:scale-[0.97] transition-transform"
		>
			<div className="w-16 h-16 rounded-full overflow-hidden shadow-soft shrink-0">
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={64} />
			</div>
			<div className="min-w-0 flex-1">
				<h3 className="text-[15px] font-semibold text-ink truncate">{place.name}</h3>
				<p className="text-[12px] text-muted truncate">
					{place.distance_km.toFixed(1)} km
					{priceLabel(place.price_level) ? ` · ${priceLabel(place.price_level)}` : ""}
				</p>
				<div className="mt-1 flex items-center gap-2 flex-wrap">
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
			className="w-[190px] shrink-0 bg-surface rounded-card shadow-card p-3 flex flex-col items-center text-center fade-up active:scale-[0.97] transition-transform"
		>
			<div className="w-[72px] h-[72px] rounded-full overflow-hidden shadow-soft -mt-6 mb-2 ring-4 ring-surface">
				<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={72} />
			</div>
			<h3 className="text-[14px] font-semibold text-ink leading-tight line-clamp-2 break-words w-full">{place.name}</h3>
			<Rating value={place.avg_rating} count={place.review_count} className="mt-1" />
			<HalalBadge status={place.halal_status} className="mt-2" />
			<p className="text-[11px] text-muted mt-1.5">{place.distance_km.toFixed(1)} km</p>
		</Link>
	);
}
