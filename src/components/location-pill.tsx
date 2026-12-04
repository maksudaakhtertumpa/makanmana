"use client";

import { useState, useRef, useEffect } from "react";
import { MapPin, ChevronDown, Search, Navigation, Clock, X } from "lucide-react";
import {
	useUserLocation,
	type ChosenLocation,
} from "@/hooks/use-user-location";

// LocationPill: shows the chosen area; opens the area sheet with
// GPS (only on tap), Nominatim area search, and recent areas.
export function LocationPill({ className = "" }: { className?: string }) {
	const { location, tooFar, resetToDefault } = useUserLocation();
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
			{open && (
				<AreaSheet
					onClose={() => setOpen(false)}
					tooFar={tooFar}
					resetToDefault={resetToDefault}
				/>
			)}
		</>
	);
}

function AreaSheet({
	onClose,
	tooFar,
	resetToDefault,
}: {
	onClose: () => void;
	tooFar: boolean;
	resetToDefault: () => void;
}) {
	const { setLocation, recent, locate, locating, gpsDenied } = useUserLocation();
	const [q, setQ] = useState("");
	const [results, setResults] = useState<ChosenLocation[]>([]);
	const [searching, setSearching] = useState(false);
	const [searched, setSearched] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

	return (
		<div
			className="fixed inset-0 z-[2000] flex items-end md:items-center justify-center bg-ink/30"
			onClick={onClose}
			role="dialog"
			aria-modal="true"
			aria-label="Choose your area"
		>
			<div
				className="bg-surface w-full md:max-w-md rounded-t-[30px] md:rounded-card p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="flex items-center justify-between">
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

				{tooFar && (
					<div className="bg-accent-light rounded-card p-3 text-[12px] text-ink flex items-center justify-between gap-2">
						<span>MakanMana covers Seri Kembangan for now</span>
						<button
							type="button"
							onClick={() => {
								resetToDefault();
								onClose();
							}}
							className="h-8 px-3 rounded-chip bg-accent text-ink text-[12px] font-semibold shrink-0"
						>
							Show Seri Kembangan
						</button>
					</div>
				)}

				<button
					type="button"
					onClick={() => {
						locate();
						onClose();
					}}
					className="h-12 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center justify-center gap-2 shadow-glow active:scale-[0.97] transition-transform"
				>
					<Navigation size={16} /> {locating ? "Locating…" : "Use my location"}
				</button>
				{gpsDenied && (
					<p className="text-[12px] text-muted -mt-2 px-1">
						Could not get your location. You can type your area below instead.
					</p>
				)}

				<div className="flex items-center gap-2 bg-bg rounded-[16px] h-12 px-4">
					<Search size={16} className="text-muted-2 shrink-0" />
					<input
						value={q}
						onChange={(e) => setQ(e.target.value)}
						placeholder="Type an area (e.g. Bangi)"
						aria-label="Search for an area"
						className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-muted-2"
					/>
					{searching && <span className="text-[11px] text-muted-2">…</span>}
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
						No match in Malaysia found. Try another spelling.
					</p>
				)}

				{recent.length > 0 && (
					<div className="flex flex-col gap-1">
						<p className="text-[11px] font-semibold text-muted-2 flex items-center gap-1.5 px-1">
							<Clock size={12} /> Recent areas
						</p>
						{recent.map((r) => (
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
	);
}
