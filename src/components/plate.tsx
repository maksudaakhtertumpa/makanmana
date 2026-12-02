// Drawn plate stand-in used when a place has no photo yet.
// Four doodle variants by cuisine; picked deterministically by id.

const VARIANTS = ["nasi", "mee", "roti", "satay"] as const;
type Variant = (typeof VARIANTS)[number];

function variantFor(name: string, cuisine: string, id?: number): Variant {
	const c = cuisine.toLowerCase();
	if (c.includes("nasi") || c.includes("malay")) return "nasi";
	if (c.includes("mee") || c.includes("noodle") || c.includes("chinese")) return "mee";
	if (c.includes("roti") || c.includes("indian")) return "roti";
	if (c.includes("satay") || c.includes("grill")) return "satay";
	const key = `${id ?? 0}-${name}`;
	return VARIANTS[key.length % VARIANTS.length];
}

const PLATE_FILLS: Record<Variant, { plate: string; food: string; accentFood: string }> = {
	nasi: { plate: "#FFFFFF", food: "#F3E9D2", accentFood: "#E0A800" },
	mee: { plate: "#FFFFFF", food: "#F5D9A8", accentFood: "#B42318" },
	roti: { plate: "#FFFFFF", food: "#EBC98A", accentFood: "#8A5A00" },
	satay: { plate: "#FFFFFF", food: "#D9A05B", accentFood: "#6B6577" },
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
	const v = variantFor(name, cuisine, id);
	const c = PLATE_FILLS[v];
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
					<circle cx="50" cy="50" r="34" fill="#C9B58A" opacity="0.35" />
					<circle cx="42" cy="44" r="7" fill={c.accentFood} />
					<circle cx="58" cy="52" r="6" fill="#E5484D" opacity="0.7" />
					<circle cx="52" cy="60" r="5" fill="#1F6B3A" opacity="0.6" />
				</>
			)}
			{v === "mee" && (
				<>
					<circle cx="50" cy="50" r="34" fill={c.food} />
					<path
						d="M30 50 Q 40 34 50 50 T 70 50"
						stroke={c.accentFood}
						strokeWidth="4"
						fill="none"
						strokeLinecap="round"
					/>
					<path
						d="M30 58 Q 45 42 60 58"
						stroke="#B42318"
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
					<circle cx="50" cy="50" r="24" fill="#DFAF5E" />
					<circle cx="50" cy="50" r="13" fill={c.accentFood} opacity="0.8" />
				</>
			)}
			{v === "satay" && (
				<>
					<rect x="38" y="24" width="7" height="52" rx="3.5" fill="#B5B0BC" />
					<rect x="30" y="30" width="23" height="14" rx="7" fill={c.food} />
					<rect x="30" y="46" width="23" height="12" rx="6" fill={c.accentFood} opacity="0.75" />
				</>
			)}
		</svg>
	);
}
