"use client";

import { useState } from "react";
import Link from "next/link";
import { Share2, Navigation, Footprints, Car, X, MapPin } from "lucide-react";
import { walkMinutes, driveMinutes, DIRECTION_LINKS } from "@/lib/geo";

// P7: phone sticky bottom bar (Share + Get directions sheet) and the laptop
// sticky side panel (mini map, distance, buttons).

export function PlaceBottomBar({
	placeId,
	placeName,
	lat,
	lng,
}: {
	placeId: number;
	placeName: string;
	lat: number;
	lng: number;
}) {
	const [sheet, setSheet] = useState(false);

	function share() {
		const url = window.location.href;
		if (navigator.share) {
			navigator
				.share({ title: placeName, url })
				.catch(() => window.open(`https://wa.me/?text=${encodeURIComponent(`${placeName} on MakanMana: ${url}`)}`, "_blank"));
			return;
		}
		window.open(`https://wa.me/?text=${encodeURIComponent(`${placeName} on MakanMana: ${url}`)}`, "_blank");
	}

	return (
		<>
			<div className="bg-surface rounded-card shadow-card p-2 flex gap-2">
				<button
					type="button"
					onClick={share}
					className="flex-1 h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
				>
					<Share2 size={16} /> Share
				</button>
				<button
					type="button"
					onClick={() => setSheet(true)}
					className="flex-1 h-12 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center gap-2 shadow-glow active:scale-[0.97] transition-transform"
				>
					<Navigation size={16} /> Get directions
				</button>
			</div>

			{sheet && (
				<div
					className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/30"
					onClick={() => setSheet(false)}
					role="dialog"
					aria-modal="true"
					aria-label="Directions"
				>
					<div
						className="bg-surface w-full rounded-t-[30px] p-5 flex flex-col gap-3"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-center justify-between">
							<h2 className="text-[16px] font-bold text-ink">Get directions</h2>
							<button
								type="button"
								onClick={() => setSheet(false)}
								aria-label="Close"
								className="w-9 h-9 flex items-center justify-center rounded-full text-muted"
							>
								<X size={18} />
							</button>
						</div>
						<a
							href={DIRECTION_LINKS.google(lat, lng)}
							target="_blank"
							rel="noopener noreferrer"
							className="h-12 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center shadow-glow"
						>
							Google Maps
						</a>
						<a
							href={DIRECTION_LINKS.waze(lat, lng)}
							target="_blank"
							rel="noopener noreferrer"
							className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center"
						>
							Waze
						</a>
						<Link
							href={`/map?place=${placeId}`}
							className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2"
						>
							<MapPin size={16} className="text-accent-dark" /> See on map
						</Link>
					</div>
				</div>
			)}
		</>
	);
}

export function PlaceSidePanel({
	placeId,
	km,
	lat,
	lng,
}: {
	placeId: number;
	km: number;
	lat: number;
	lng: number;
}) {
	return (
		<>
			<Link
				href={`/map?place=${placeId}`}
				className="relative block h-[200px] rounded-card shadow-card bg-map overflow-hidden"
			>
				<span className="absolute inset-0 flex items-center justify-center">
					<MapPin size={36} className="text-accent-dark" />
				</span>
				<span className="absolute bottom-3 inset-x-3 h-10 rounded-btn bg-surface shadow-soft text-ink text-sm font-semibold flex items-center justify-center">
					See on map
				</span>
			</Link>

			<div className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-3">
				<h3 className="text-[14px] font-semibold text-ink">Getting there</h3>
				<div className="grid grid-cols-2 gap-2">
					<div className="bg-bg rounded-chip p-3 flex flex-col items-center gap-0.5">
						<Footprints size={16} className="text-accent-dark" />
						<span className="text-[13px] font-semibold text-ink">{walkMinutes(km)} min</span>
						<span className="text-[10px] text-muted-2">walk (est.)</span>
					</div>
					<div className="bg-bg rounded-chip p-3 flex flex-col items-center gap-0.5">
						<Car size={16} className="text-accent-dark" />
						<span className="text-[13px] font-semibold text-ink">{driveMinutes(km)} min</span>
						<span className="text-[10px] text-muted-2">drive (est.)</span>
					</div>
				</div>
				<p className="text-[12px] text-muted text-center">{km.toFixed(1)} km away</p>
				<a
					href={DIRECTION_LINKS.google(lat, lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-12 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center shadow-glow"
				>
					Google Maps
				</a>
				<a
					href={DIRECTION_LINKS.waze(lat, lng)}
					target="_blank"
					rel="noopener noreferrer"
					className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center"
				>
					Waze
				</a>
			</div>
		</>
	);
}
