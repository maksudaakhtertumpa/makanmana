// Food icon per place: Lucide icon inside the soft cuisine-group circle.
// Name keywords win over cuisine; the icon colour is a darker shade of the
// circle's background colour.

import { Pizza, Drumstick, Sandwich, Fish, Coffee, CupSoda, CakeSlice, Soup, UtensilsCrossed, Flame } from "lucide-react";
import { cuisineGroup, GROUP_BG, type CuisineGroup } from "@/lib/cuisine";

type IconVariant =
	| "pizza"
	| "drumstick"
	| "sandwich"
	| "fish"
	| "coffee"
	| "cupsoda"
	| "cakeslice"
	| "soup"
	| "utensils"
	| "flame";

const ICONS: Record<IconVariant, typeof Pizza> = {
	pizza: Pizza,
	drumstick: Drumstick,
	sandwich: Sandwich,
	fish: Fish,
	coffee: Coffee,
	cupsoda: CupSoda,
	cakeslice: CakeSlice,
	soup: Soup,
	utensils: UtensilsCrossed,
	flame: Flame,
};

// name keywords first, then cuisine
const NAME_KEYWORDS: Array<[RegExp, IconVariant]> = [
	[/pizza|domino/i, "pizza"],
	[/kfc|chicken|marrybrown|richeese|ayam/i, "drumstick"],
	[/burger|mcdonald/i, "sandwich"],
	[/subway/i, "sandwich"],
	[/sushi/i, "fish"],
	[/tealive|zus|coffee|kopi|cafe|starbucks/i, "coffee"],
	[/tea|cha\b|mixue|coolblog|llaollao/i, "cupsoda"],
	[/cake|secret recipe|baker|berry|dessert/i, "cakeslice"],
	[/laksa|mee|noodle|soup/i, "soup"],
	[/seafood|ikan/i, "fish"],
	[/nasi|lemak|warung/i, "utensils"],
	[/roti|canai|curry|mamak/i, "flame"],
];

const GROUP_ICON: Record<CuisineGroup, IconVariant> = {
	Malay: "utensils",
	Chinese: "soup",
	Indian: "flame",
	Western: "sandwich",
	"Fast food": "drumstick",
	"Middle Eastern": "flame",
	"Japanese & Korean": "fish",
	"Cafe & Dessert": "coffee",
	Other: "utensils",
};

// darker shade of the group's circle colour (for 50-level pastels -> 700-level)
const ICON_COLOUR: Record<CuisineGroup, string> = {
	Malay: "#B45309", // amber-700
	Chinese: "#C2410C", // orange-700
	Indian: "#4338CA", // indigo-700
	Western: "#15803D", // green-700
	"Fast food": "#B91C1C", // red-700
	"Middle Eastern": "#7C3AED", // violet-700
	"Japanese & Korean": "#0F766E", // teal-700
	"Cafe & Dessert": "#BE185D", // pink-700
	Other: "#52525B", // zinc-700
};

export function iconVariantFor(name: string, cuisine: string): IconVariant {
	const n = name.toLowerCase();
	for (const [re, v] of NAME_KEYWORDS) {
		if (re.test(n)) return v;
	}
	return GROUP_ICON[cuisineGroup(cuisine)];
}

export function foodCircleStyle(cuisine: string): { background: string; color: string } {
	const g = cuisineGroup(cuisine);
	return { background: GROUP_BG[g], color: ICON_COLOUR[g] };
}

// O3/R2-6: no chain logos (trademarks) — a letter avatar is the brand mark.
export function PlaceAvatar({
	name,
	size = 28,
	className = "",
}: {
	name: string;
	size?: number;
	className?: string;
}) {
	return (
		<span
			className={`inline-flex items-center justify-center rounded-full font-bold ${className}`}
			style={{ ...{ background: "#FFF6E3", color: "#B45309" }, width: size, height: size, fontSize: size * 0.42 }}
			aria-hidden="true"
		>
			{name.charAt(0).toUpperCase()}
		</span>
	);
}

export function FoodIcon({
	name,
	cuisine,
	size = 28,
	className = "",
}: {
	name: string;
	cuisine: string;
	size?: number;
	className?: string;
}) {
	const Icon = ICONS[iconVariantFor(name, cuisine)];
	const style = foodCircleStyle(cuisine);
	return (
		<span
			className={`inline-flex items-center justify-center rounded-full ${className}`}
			style={{ ...style, width: size * 2, height: size * 2 }}
		>
			<Icon size={size} strokeWidth={1.75} aria-hidden="true" />
		</span>
	);
}
