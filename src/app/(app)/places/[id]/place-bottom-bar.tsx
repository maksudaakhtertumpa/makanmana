"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Share2, Navigation, Footprints, Car, X, MapPin, Copy } from "lucide-react";
import { walkMinutes, driveMinutes, DIRECTION_LINKS, openGrab } from "@/lib/geo";

// D3: a real Leaflet mini map with one pin, loaded client-only
const MiniMap = dynamic(() => import("@/components/map-view"), {
	ssr: false,
	loading: () => <div className="h-[200px] w-full bg-map animate-pulse rounded-card" />,
});

// P7: phone sticky bottom bar (Share + Get directions sheet) and the laptop
// sticky side panel (mini map, distance, buttons).

// R2-3: each row is 52px, in a fixed order, in a portal on document.body
// (z-[2000], above the nav) so no stacking context can trap the sheet.
function DirectionsRow({
	href,
	onClick,
	icon,
	label,
	primary,
}: {
	href?: string;
	onClick?: () => void;
	icon: React.ReactNode;
	label: string;
	primary?: boolean;
}) {
	const cls = `h-[52px] rounded-btn text-sm font-semibold flex items-center justify-center gap-2 ${
		primary ? "bg-accent text-ink shadow-glow" : "bg-surface border border-border text-ink"
	}`;
	if (href) {
		return (
			<a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
				{icon} {label}
			</a>
		);
	}
	return (
		<button type="button" onClick={onClick} className={cls}>
			{icon} {label}
		</button>
	);
}

export function PlaceBottomBar({
	placeId,
	placeName,
	lat,
	lng,
	address,
}: {
	placeId: number;
	placeName: string;
	lat: number;
	lng: number;
	address?: string;
}) {
	const [sheet, setSheet] = useState(false);
	const [copied, setCopied] = useState(false);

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

	function copyAddress() {
		if (address) {
			navigator.clipboard?.writeText(address).catch(() => {});
		}
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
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

			{sheet &&
				createPortal(
					<div
						className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/30"
						onClick={() => setSheet(false)}
						role="dialog"
						aria-modal="true"
						aria-label="Directions"
					>
						<div
							className="bg-surface w-full rounded-t-[30px] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-3 max-h-[85dvh] overflow-y-auto"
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
							<Link
								href={`/map?place=${placeId}`}
								className="h-[52px] rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2"
							>
								<MapPin size={16} className="text-accent-dark" /> See on map
							</Link>
							<DirectionsRow
								href={DIRECTION_LINKS.google(lat, lng)}
								icon={<MapPin size={16} />}
								label="Google Maps"
								primary
							/>
							<DirectionsRow
								href={DIRECTION_LINKS.waze(lat, lng)}
								icon={<Navigation size={16} />}
								label="Waze"
							/>
							<DirectionsRow
								onClick={() => openGrab(lat, lng)}
								icon={<Car size={16} />}
								label="Grab (app)"
							/>
							<DirectionsRow
								onClick={copyAddress}
								icon={<Copy size={16} />}
								label={copied ? "Address copied" : "Copy address"}
							/>
						</div>
					</div>,
					document.body
				)}
		</>
	);
}

export function PlaceSidePanel({
	placeId,
	name,
	km,
	lat,
	lng,
	address,
}: {
	placeId: number;
	name: string;
	km: number;
	lat: number;
	lng: number;
	address?: string;
}) {
	return (
		<>
			<div className="relative h-[200px] rounded-card shadow-card overflow-hidden">
				<MiniMap
					places={[{
						id: placeId,
						name,
						lat,
						lng,
						address: address ?? "",
						cuisine: "",
						price_level: 0,
						opening_hours: "",
						halal_status: "",
						cert_photo_url: null,
						photo_url: null,
						avg_rating: 0,
						review_count: 0,
						status: "live",
						created_by: null,
						dishes: null,
						status_source: null,
						status_note: null,
						checked_at: null,
						cert_expiry: null,
						price_min: null,
						price_max: null,
						distance_km: km,
					}]}
					centre={{ lat, lng }}
					userCoords={null}
					selectedId={placeId}
					focusId={placeId}
					focusIds={[]}
					route={null}
					mapLabel={`Map showing ${name}`}
					onPinClick={() => {}}
				/>
				<Link
					href={`/map?place=${placeId}`}
					className="absolute bottom-3 inset-x-3 h-10 rounded-btn bg-surface shadow-soft text-ink text-sm font-semibold flex items-center justify-center z-[500]"
				>
					View on full map
				</Link>
			</div>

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
				<button
					type="button"
					onClick={() => openGrab(lat, lng)}
					className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2"
				>
					<Car size={16} /> Grab (app)
				</button>
				{address && (
					<button
						type="button"
						onClick={() => navigator.clipboard?.writeText(address).catch(() => {})}
						className="h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center gap-2"
					>
						<Copy size={16} /> Copy address
					</button>
				)}
			</div>
		</>
	);
}
