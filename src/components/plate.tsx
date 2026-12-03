// Drawn plate stand-in used when a place has no photo yet.
// The art is picked by cuisine GROUP (nasi, mee, roti, grill, burger, cup,
// cake) and colours are varied by place id so neighbouring cards differ.

import { cuisineGroup } from "@/lib/cuisine";

type Variant = "nasi" | "mee" | "roti" | "grill" | "burger" | "cup" | "cake";

function variantForGroup(raw: string): Variant {
	switch (cuisineGroup(raw)) {
		case "Malay":
			return "nasi";
		case "Indian":
			return "roti";
		case "Chinese":
			return "mee";
		case "Middle Eastern":
			return "grill";
		case "Western":
			return "burger";
		case "Fast food":
			return "burger";
		case "Cafe & Dessert":
			return "cake";
		case "Japanese & Korean":
			return "cup";
		default:
			return "nasi";
	}
}

// Small deterministic hue rotation by place id: neighbouring ids differ.
function hueShift(id?: number): number {
	if (id == null) return 0;
	return ((id * 47) % 11) - 5; // -5..5 degrees of lightness/hue jitter
}

function shade(hex: string, shift: number): string {
	const n = parseInt(hex.slice(1), 16);
	const clamp = (v: number) => Math.max(0, Math.min(255, v));
	const r = clamp(((n >> 16) & 255) + shift * 2);
	const g = clamp(((n >> 8) & 255) + shift);
	const b = clamp((n & 255) - shift);
	return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const BASE: Record<Variant, { plate: string; food: string; accent: string }> = {
	nasi: { plate: "#FFFFFF", food: "#F3E9D2", accent: "#E0A800" },
	mee: { plate: "#FFFFFF", food: "#F5D9A8", accent: "#B42318" },
	roti: { plate: "#FFFFFF", food: "#EBC98A", accent: "#8A5A00" },
	grill: { plate: "#FFFFFF", food: "#D9A05B", accent: "#6B6577" },
	burger: { plate: "#FFFFFF", food: "#EBC285", accent: "#8A5A00" },
	cup: { plate: "#FFFFFF", food: "#F1E6D4", accent: "#B42318" },
	cake: { plate: "#FFFFFF", food: "#F6D8C3", accent: "#E5484D" },
};

export function Plate({
	name,
	cuisine,
	id,
	size = 64,
	className = "",
}: {
	name: string;
	cuisine: string;
	id?: number;
	size?: number;
	className?: string;
}) {
	const v = variantForGroup(cuisine);
	const shift = hueShift(id);
	const c = {
		plate: BASE[v].plate,
		food: shade(BASE[v].food, shift),
		accent: shade(BASE[v].accent, shift),
	};
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 100 100"
			role="img"
			aria-label={`${name} food plate`}
			className={className}
		>
			<circle cx="50" cy="50" r="48" fill={c.plate} />
			<circle cx="50" cy="50" r="44" fill="none" stroke="#F0ECE6" strokeWidth="2" />
			{v === "nasi" && (
				<>
					<circle cx="50" cy="50" r="34" fill={c.food} />
					<circle cx="50" cy="50" r="34" fill={shade("#C9B58A", shift)} opacity="0.35" />
					<circle cx="42" cy="44" r="7" fill={c.accent} />
					<circle cx="58" cy="52" r="6" fill={shade("#E5484D", shift)} opacity="0.7" />
					<circle cx="52" cy="60" r="5" fill={shade("#1F6B3A", shift)} opacity="0.6" />
				</>
			)}
			{v === "mee" && (
				<>
					<circle cx="50" cy="50" r="34" fill={c.food} />
					<path
						d="M30 50 Q 40 34 50 50 T 70 50"
						stroke={c.accent}
						strokeWidth="4"
						fill="none"
						strokeLinecap="round"
					/>
					<path
						d="M30 58 Q 45 42 60 58"
						stroke={shade("#B42318", shift)}
						strokeOpacity="0.6"
						strokeWidth="3.5"
						fill="none"
						strokeLinecap="round"
					/>
				</>
			)}
			{v === "roti" && (
				<>
					<circle cx="50" cy="50" r="32" fill={c.food} />
					<circle cx="50" cy="50" r="24" fill={shade("#DFAF5E", shift)} />
					<circle cx="50" cy="50" r="13" fill={c.accent} opacity="0.8" />
				</>
			)}
			{v === "grill" && (
				<>
					<rect x="32" y="20" width="36" height="8" rx="4" fill={c.accent} opacity="0.55" />
					<rect x="30" y="32" width="40" height="14" rx="6" fill={c.food} />
					<rect x="30" y="48" width="40" height="14" rx="6" fill={c.accent} opacity="0.8" />
					<rect x="34" y="66" width="32" height="6" rx="3" fill={shade("#B5B0BC", shift)} />
				</>
			)}
			{v === "burger" && (
				<>
					<path d="M30 38 Q 50 22 70 38 Z" fill={c.accent} />
					<rect x="30" y="38" width="40" height="7" rx="3.5" fill={shade("#1F6B3A", shift)} opacity="0.75" />
					<rect x="32" y="45" width="36" height="9" rx="4.5" fill={c.food} />
					<rect x="30" y="54" width="40" height="7" rx="3.5" fill={shade("#B42318", shift)} opacity="0.7" />
					<path d="M30 61 Q 50 74 70 61 Z" fill={c.accent} />
				</>
			)}
			{v === "cup" && (
				<>
					<path d="M36 40 h28 v18 a14 14 0 0 1 -28 0 Z" fill={c.plate} stroke={c.accent} strokeWidth="2.5" />
					<path d="M64 44 q10 4 0 12" fill="none" stroke={c.accent} strokeWidth="2.5" />
					<rect x="40" y="30" width="20" height="5" rx="2.5" fill={c.accent} opacity="0.5" />
					<line x1="46" y1="40" x2="46" y2="64" stroke={c.food} strokeWidth="3" />
				</>
			)}
			{v === "cake" && (
				<>
					<path d="M34 52 h32 l4 20 h-40 Z" fill={c.food} />
					<path d="M36 52 h28 l3 8 h-34 Z" fill={c.accent} opacity="0.7" />
					<circle cx="50" cy="44" r="6" fill={c.accent} />
					<line x1="50" y1="44" x2="50" y2="36" stroke={shade("#B5B0BC", shift)} strokeWidth="2" />
					<circle cx="50" cy="34" r="3" fill={shade("#E0A800", shift)} />
				</>
			)}
		</svg>
	);
}
