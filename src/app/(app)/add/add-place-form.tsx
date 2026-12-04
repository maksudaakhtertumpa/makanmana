"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, MapPin } from "lucide-react";
import { FoodIcon } from "@/components/food-icon";
import { useGeo } from "@/hooks/use-geo";
import { useUserLocation } from "@/hooks/use-user-location";
import { useToast } from "@/components/ui";

const PinPicker = dynamic(() => import("./pin-picker"), {
	ssr: false,
	loading: () => <div className="w-full h-[220px] bg-map rounded-card" />,
});

// O8: halal options — a JAKIM claim needs evidence; "Not sure" maps to
// unverified. "Not halal" stays available (O3).
const STATUSES = [
	{ value: "unverified", label: "Not sure / Unverified", hint: "Let the admin check" },
	{ value: "muslim_owned", label: "Muslim-owned (I know the owner)", hint: "The owner is Muslim" },
	{ value: "pork_free", label: "Pork-free only", hint: "No pork on the menu" },
	{ value: "not_halal", label: "Not halal", hint: "Serves pork or alcohol" },
];

export function AddPlaceForm() {
	const router = useRouter();
	const { coords, locate, locating } = useGeo();
	const toast = useToast();
	// O8: the pin starts at the user's chosen location (default Seri Kembangan)
	const { location } = useUserLocation();
	const [name, setName] = useState("");
	const [address, setAddress] = useState("");
	const [cuisine, setCuisine] = useState("");
	const [price, setPrice] = useState(2);
	const [hours, setHours] = useState("");
	const [status, setStatus] = useState("unverified");
	const [certPhoto, setCertPhoto] = useState<File | null>(null);
	const [jakimLink, setJakimLink] = useState("");
	const [jakimClaim, setJakimClaim] = useState(false);
	const [jakimError, setJakimError] = useState("");
	const [pin, setPin] = useState({ lat: location.lat, lng: location.lng });
	const [error, setError] = useState("");
	const [sending, setSending] = useState(false);
	const [done, setDone] = useState(false);

	// keep the pin in step if the user changes area later
	useEffect(() => {
		setPin({ lat: location.lat, lng: location.lng });
	}, [location.lat, location.lng]);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		if (!name.trim() || !cuisine.trim()) {
			setError("Please fill in the name and cuisine.");
			return;
		}
		if (jakimClaim && !certPhoto && !jakimLink.trim()) {
			setJakimError("A JAKIM claim needs a certificate photo or a portal link.");
			return;
		}
		setJakimError("");
		setSending(true);
		setError("");
		const body = new FormData();
		body.set("name", name);
		body.set("address", address);
		body.set("cuisine", cuisine);
		body.set("price_level", String(price));
		body.set("opening_hours", hours);
		body.set("halal_status", jakimClaim ? "jakim" : status);
		body.set("jakim_evidence_link", jakimLink.trim());
		body.set("jakim_claimed", jakimClaim ? "1" : "");
		body.set("lat", String(pin.lat));
		body.set("lng", String(pin.lng));
		if (certPhoto) body.set("cert_photo", certPhoto);
		const res = await fetch("/api/places", { method: "POST", body });
		setSending(false);
		if (res.ok) {
			setDone(true);
			toast("Thanks! An admin will check it soon.");
			router.refresh();
		} else {
			const data = (await res.json().catch(() => ({}))) as { error?: string; place_id?: number };
			if (data.place_id) {
				setError(
					`This place may already exist: /places/${data.place_id}. Check it before submitting again.`
				);
			} else {
				setError(data.error ?? "Could not submit the place. Try again.");
			}
		}
	}

	if (done) {
		return (
			<div className="flex flex-col items-center gap-4 py-10 text-center fade-up">
				<div className="float">
					<FoodIcon name={name} cuisine={cuisine} size={48} />
				</div>
				<h2 className="text-[20px] font-bold text-ink">Thanks! An admin will check it soon.</h2>
				<div className="flex gap-2">
					<Link
						href="/profile"
						className="h-12 px-5 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center"
					>
						See my contributions
					</Link>
					<Link
						href="/"
						className="h-12 px-5 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center shadow-glow"
					>
						Back to Home
					</Link>
				</div>
			</div>
		);
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-5">
			<div className="flex flex-col gap-2">
				<label htmlFor="place-name" className="text-[13px] font-semibold text-ink">
					Name
				</label>
				<input
					id="place-name"
					value={name}
					onChange={(e) => setName(e.target.value)}
					placeholder="e.g. Nasi Lemak Warisan"
					className="input"
				/>
			</div>

			<div className="flex flex-col gap-2">
				<label htmlFor="place-address" className="text-[13px] font-semibold text-ink">
					Address
				</label>
				<input
					id="place-address"
					value={address}
					onChange={(e) => setAddress(e.target.value)}
					placeholder="Street, Seri Kembangan"
					className="input"
				/>
			</div>

			<div className="grid grid-cols-2 gap-3">
				<div className="flex flex-col gap-2">
					<label htmlFor="place-cuisine" className="text-[13px] font-semibold text-ink">
						Cuisine
					</label>
					<input
						id="place-cuisine"
						value={cuisine}
						onChange={(e) => setCuisine(e.target.value)}
						placeholder="Malay, Indian…"
						className="input"
					/>
				</div>
				<div className="flex flex-col gap-2">
					<label htmlFor="place-price" className="text-[13px] font-semibold text-ink">
						Price
					</label>
					<select
						id="place-price"
						value={price}
						onChange={(e) => setPrice(parseInt(e.target.value))}
						className="input"
					>
						<option value={1}>RM 1–10</option>
						<option value={2}>RM 10–30</option>
						<option value={3}>RM 30+</option>
					</select>
				</div>
			</div>

			<div className="flex flex-col gap-2">
				<label htmlFor="place-hours" className="text-[13px] font-semibold text-ink">
					Opening hours
				</label>
				<input
					id="place-hours"
					value={hours}
					onChange={(e) => setHours(e.target.value)}
					placeholder="e.g. 9 AM to 10 PM"
					className="input"
				/>
			</div>

			<div className="flex flex-col gap-2">
				<span className="text-[13px] font-semibold text-ink">Halal status</span>
				<label className="h-[56px] rounded-btn bg-surface border border-border flex items-center gap-3 px-4 cursor-pointer">
					<input
						type="checkbox"
						checked={jakimClaim}
						onChange={(e) => setJakimClaim(e.target.checked)}
						className="accent-[#E0A800]"
					/>
					<span className="text-sm font-medium text-ink">I believe it is JAKIM certified</span>
				</label>
				{jakimClaim && (
					<div className="flex flex-col gap-2 bg-accent-light rounded-card p-4 fade-up">
						<p className="text-[12px] text-ink">
							JAKIM claims need evidence: a certificate photo or a JAKIM portal link. An
							admin will verify before the place goes live as JAKIM certified.
						</p>
						<label className="text-[12px] font-semibold text-ink" htmlFor="jakim-link">
							JAKIM portal link (optional)
						</label>
						<input
							id="jakim-link"
							value={jakimLink}
							onChange={(e) => setJakimLink(e.target.value)}
							placeholder="https://www.halal.gov.my/..."
							className="input"
						/>
						<label className="h-[52px] rounded-btn bg-surface border border-border flex items-center gap-2 px-4 text-sm text-muted cursor-pointer">
							<Camera size={18} className="text-accent-dark" />
							{certPhoto ? certPhoto.name.slice(0, 30) : "Add certificate photo"}
							<input
								type="file"
								accept="image/jpeg,image/png,image/webp"
								className="sr-only"
								onChange={(e) => setCertPhoto(e.target.files?.[0] ?? null)}
							/>
						</label>
					</div>
				)}
				{STATUSES.map((s) => (
					<button
						key={s.value}
						type="button"
						onClick={() => setStatus(s.value)}
						aria-pressed={status === s.value}
						className={`h-[56px] rounded-btn px-4 flex flex-col justify-center text-left ${
							status === s.value
								? "bg-accent-light border border-accent-dark/40"
								: "bg-surface border border-border"
						}`}
					>
						<span className="text-sm font-medium text-ink">{s.label}</span>
						<span className="text-[11px] text-muted">{s.hint}</span>
					</button>
				))}
			</div>

			<div className="flex flex-col gap-2">
				<span className="text-[13px] font-semibold text-ink">Halal certificate photo (optional)</span>
				<label className="h-[52px] rounded-btn bg-surface border border-border flex items-center gap-2 px-4 text-sm text-muted cursor-pointer">
					<Camera size={18} className="text-accent-dark" />
					{certPhoto ? certPhoto.name.slice(0, 30) : "Add certificate photo"}
					<input
						type="file"
						accept="image/*"
						className="sr-only"
						onChange={(e) => setCertPhoto(e.target.files?.[0] ?? null)}
					/>
				</label>
			</div>

			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between">
					<span className="text-[13px] font-semibold text-ink">Pin the location</span>
					<button
						type="button"
						onClick={locate}
						className="h-9 px-3 rounded-chip bg-surface border border-border text-[12px] font-medium text-ink flex items-center gap-1.5"
					>
						<MapPin size={14} className="text-you-are-here" />
						{locating ? "Locating…" : "Use my location"}
					</button>
				</div>
				{coords && (
					<button
						type="button"
						onClick={() => setPin({ lat: coords.lat, lng: coords.lng })}
						className="text-[12px] text-accent-dark font-semibold self-start"
					>
						Drop pin at my location
					</button>
				)}
				<div className="h-[220px] rounded-card overflow-hidden shadow-soft">
					<PinPicker pin={pin} onPin={setPin} />
				</div>
				<p className="text-[11px] text-muted-2">
					Pin: {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)} · tap the map to move it
				</p>
			</div>

			{error && <p className="text-[13px] text-danger">{error}</p>}
			{jakimError && <p className="text-[13px] text-danger">{jakimError}</p>}

			<button
				type="submit"
				disabled={sending}
				className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
			>
				{sending ? "Submitting…" : "Submit for review"}
			</button>
		</form>
	);
}
