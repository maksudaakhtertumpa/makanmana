"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { MapPin, ChevronDown, Search, Navigation, Clock, X } from "lucide-react";
import {
	useUserLocation,
	type ChosenLocation,
} from "@/hooks/use-user-location";

// R2-5: quick areas around Seri Kembangan the app actually covers.
const QUICK_AREAS: ChosenLocation[] = [
	{ lat: 3.03333, lng: 101.71667, label: "Seri Kembangan" },
	{ lat: 3.0187, lng: 101.7187, label: "The Mines" },
	{ lat: 3.0102, lng: 101.7042, label: "Putra Permai" },
	{ lat: 3.0041, lng: 101.7211, label: "Taman Equine" },
	{ lat: 3.0078, lng: 101.7374, label: "Sri Serdang" },
	{ lat: 3.0178, lng: 101.7474, label: "Serdang Raya" },
	{ lat: 3.0257, lng: 101.7353, label: "Balakong" },
	{ lat: 2.9999, lng: 101.7187, label: "UPM" },
];

// LocationPill: shows the chosen area; opens the area sheet with
// GPS (only on tap), Nominatim area search, quick areas and recent areas.
export function LocationPill({ className = "" }: { className?: string }) {
	const { location } = useUserLocation();
	const [open, setOpen] = useState(false);

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				aria-label={`Location: ${location.label}. Change area`}
				className={`flex items-center gap-1.5 text-[13px] font-medium text-muted min-h-[44px] active:scale-[0.97] transition-transform ${className}`}
			>
				<MapPin size={15} className="text-accent-dark" />
				<span className="truncate max-w-[150px]">{location.label}</span>
				<ChevronDown size={13} />
			</button>
			{open && <AreaSheet onClose={() => setOpen(false)} />}
		</>
	);
}

function AreaSheet({ onClose }: { onClose: () => void }) {
	const { setLocation, recent, locate, locating, gpsDenied } = useUserLocation();
	const [q, setQ] = useState("");
	const [results, setResults] = useState<ChosenLocation[]>([]);
	const [searching, setSearching] = useState(false);
	const [searched, setSearched] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	// the input is visible and focused as soon as the sheet opens
	useEffect(() => {
		const t = setTimeout(() => inputRef.current?.focus(), 80);
		return () => clearTimeout(t);
	}, []);

	useEffect(() => {
		if (timer.current) clearTimeout(timer.current);
		if (q.trim().length < 3) {
			setResults([]);
			setSearched(false);
			return;
		}
		setSearching(true);
		timer.current = setTimeout(async () => {
			try {
				const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(q.trim())}`);
				const d = (await res.json()) as { results?: ChosenLocation[] };
				setResults(d.results ?? []);
			} catch {
				setResults([]);
			} finally {
				setSearching(false);
				setSearched(true);
			}
		}, 500);
		return () => {
			if (timer.current) clearTimeout(timer.current);
		};
	}, [q]);

	// R2-5: recent areas keep areas only — no road entries.
	const recentAreas = recent.filter(
		(r) => !/(jalan|jln|lebuhraya|persiaran|lorong|highway|road|persiaran|jln\.)/i.test(r.label)
	);

	// R2-5: rendered in a portal on document.body so no parent stacking
	// context can clip it — centred modal on laptop, bottom sheet on phone.
	return createPortal(
		<div
			className="fixed inset-0 z-[2000] flex items-end md:items-center md:justify-center bg-ink/30"
			onClick={onClose}
			role="dialog"
			aria-modal="true"
			aria-label="Choose your area"
		>
			<div
				className="bg-surface w-full md:max-w-md md:rounded-card rounded-t-[30px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col md:items-stretch gap-4 md:max-h-[80vh] max-h-[88dvh] overflow-hidden md:mx-6"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="flex items-center justify-between shrink-0">
					<h2 className="text-[18px] font-bold text-ink">Choose your area</h2>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close"
						className="w-9 h-9 flex items-center justify-center rounded-full text-muted"
					>
						<X size={18} />
					</button>
				</div>

				<button
					type="button"
					onClick={() => {
						locate();
						onClose();
					}}
					className="h-12 shrink-0 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center gap-2 shadow-glow active:scale-[0.97] transition-transform"
				>
					<Navigation size={16} /> {locating ? "Locating…" : "Use my current location"}
				</button>
				{gpsDenied && (
					<p className="text-[12px] text-muted -mt-2 px-1 shrink-0">
						Could not get your location. You can type your area below instead.
					</p>
				)}

				<div className="flex items-center gap-2 bg-bg rounded-[16px] h-12 px-4 shrink-0">
					<Search size={16} className="text-muted-2 shrink-0" />
					<input
						ref={inputRef}
						value={q}
						onChange={(e) => setQ(e.target.value)}
						placeholder="Type an area"
						aria-label="Search for an area"
						autoComplete="off"
						className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-muted-2 min-w-0"
					/>
					{searching && <span className="text-[11px] text-muted-2">…</span>}
				</div>

				<div className="overflow-y-auto flex flex-col gap-4 -mx-1 px-1">
					<div className="flex flex-wrap gap-2">
						{QUICK_AREAS.map((a) => (
							<button
								key={a.label}
								type="button"
								onClick={() => {
									setLocation(a);
									onClose();
								}}
								className="h-9 px-3 rounded-chip bg-bg border border-border text-[12px] font-medium text-ink active:scale-[0.97] transition-transform"
							>
								{a.label}
							</button>
						))}
					</div>

					{results.length > 0 && (
						<div className="flex flex-col gap-1">
							{results.map((r) => (
								<button
									key={`${r.lat},${r.lng}`}
									type="button"
									onClick={() => {
										setLocation(r);
										onClose();
									}}
									className="text-left px-4 py-3 rounded-chip hover:bg-bg active:scale-[0.98] transition-transform"
								>
									<span className="text-sm font-medium text-ink block truncate">{r.label}</span>
									{"full" in r && (
										<span className="text-[11px] text-muted-2 block truncate">
											{(r as { full?: string }).full}
										</span>
									)}
								</button>
							))}
						</div>
					)}
					{searched && !searching && results.length === 0 && (
						<p className="text-[12px] text-muted text-center">
							No area found. Try another spelling.
						</p>
					)}

					{recentAreas.length > 0 && (
						<div className="flex flex-col gap-1">
							<p className="text-[11px] font-semibold text-muted-2 flex items-center gap-1.5 px-1">
								<Clock size={12} /> Recent areas
							</p>
							{recentAreas.map((r) => (
								<button
									key={`${r.lat},${r.lng}`}
									type="button"
									onClick={() => {
										setLocation(r);
										onClose();
									}}
									className="text-left px-4 py-3 rounded-chip hover:bg-bg active:scale-[0.98] transition-transform"
								>
									<span className="text-sm font-medium text-ink block truncate">{r.label}</span>
								</button>
							))}
						</div>
					)}
				</div>
			</div>
		</div>,
		document.body
	);
}
