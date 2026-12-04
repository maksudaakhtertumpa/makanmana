// Display-level cuisine groups. The raw OSM cuisine stays in the database;
// only chips, filtering and plate art use these groups.

export const CUISINE_GROUPS = [
	"Malay",
	"Chinese",
	"Indian",
	"Western",
	"Fast food",
	"Middle Eastern",
	"Japanese & Korean",
	"Cafe & Dessert",
	"Other",
] as const;

export type CuisineGroup = (typeof CUISINE_GROUPS)[number];

const RAW_TO_GROUP: Record<string, CuisineGroup> = {
	// Malay
	malay: "Malay", "malaysian": "Malay", nasi: "Malay", lemak: "Malay",
	satay: "Malay", mamak: "Malay", regional: "Malay", local: "Malay",
	indonesian: "Malay", warung: "Malay", "banana_leaf": "Indian",
	// Indian
	indian: "Indian", roti: "Indian", "north_indian": "Indian", "south_indian": "Indian",
	dosa: "Indian", briyani: "Indian", curry: "Indian",
	// Chinese
	chinese: "Chinese", cantonese: "Chinese", noodle: "Chinese", noodles: "Chinese",
	dumpling: "Chinese", dim_sum: "Chinese", "dimsum": "Chinese", hakka: "Chinese",
	hokkien: "Chinese", sichuan: "Chinese", "hot_pot": "Chinese", porridge: "Chinese",
	wonton: "Chinese", bak_kut_teh: "Chinese", soup: "Chinese", seafood: "Chinese",
	// Western
	western: "Western", burger: "Fast food", american: "Western", italian: "Western",
	pizza: "Western", pasta: "Western", sandwich: "Western", steak: "Western",
	grill: "Western", "barbecue": "Western", bbq: "Western", european: "Western",
	// Fast food
	"fast food": "Fast food", "fast_food": "Fast food", fried_food: "Fast food",
	fried_chicken: "Fast food", chicken: "Fast food", kebab: "Fast food",
	// Middle Eastern
	arab: "Middle Eastern", "middle_eastern": "Middle Eastern", shawarma: "Middle Eastern",
	kebab_shop: "Middle Eastern", falafel: "Middle Eastern", turkish: "Middle Eastern",
	persian: "Middle Eastern",
	// Japanese & Korean
	japanese: "Japanese & Korean", sushi: "Japanese & Korean", ramen: "Japanese & Korean",
	udon: "Japanese & Korean", korean: "Japanese & Korean", "korean_bbq": "Japanese & Korean",
	bibimbap: "Japanese & Korean", donburi: "Japanese & Korean",
	// Cafe & Dessert
	cafe: "Cafe & Dessert", coffee: "Cafe & Dessert", coffee_shop: "Cafe & Dessert",
	tea: "Cafe & Dessert", bubble_tea: "Cafe & Dessert", cake: "Cafe & Dessert",
	bakery: "Cafe & Dessert", dessert: "Cafe & Dessert", ice_cream: "Cafe & Dessert",
	"ice_cream_parlor": "Cafe & Dessert", pastry: "Cafe & Dessert", donut: "Cafe & Dessert",
	chocolate: "Cafe & Dessert", juice: "Cafe & Dessert", snacks: "Cafe & Dessert",
};

export function cuisineGroup(raw: string): CuisineGroup {
	if (!raw) return "Other";
	const key = raw.toLowerCase().trim();
	// exact then first token (handles "indian;pakistani" style values)
	if (RAW_TO_GROUP[key]) return RAW_TO_GROUP[key];
	const first = key.split(";")[0].trim();
	return RAW_TO_GROUP[first] ?? "Other";
}

// R2-6: display capitalisation — "western" never appears in the UI
export function cap(s: string): string {
	if (!s) return s;
	return s.charAt(0).toUpperCase() + s.slice(1);
}

// R2-8: one rule — burger, fried-chicken and pizza chains are "Fast food"
const FAST_FOOD_BRANDS =
	/(mcdonald|kfc|burger king|pizza hut|domino|texas chicken|subway|wendy|popeyes|marrybrown)/i;

export function placeCuisineGroup(name: string, raw: string): CuisineGroup {
	if (FAST_FOOD_BRANDS.test(name)) return "Fast food";
	return cuisineGroup(raw);
}

// Soft background colour per group so cards differ at a glance.
export const GROUP_BG: Record<CuisineGroup, string> = {
	Malay: "#FFF6E3",
	Chinese: "#FDF0EA",
	Indian: "#F0F4FF",
	Western: "#F4FBF0",
	"Fast food": "#FFF1F0",
	"Middle Eastern": "#F7F3FF",
	"Japanese & Korean": "#F0FAF9",
	"Cafe & Dessert": "#FFF0F6",
	Other: "#F6F5F2",
};

export const ALL_GROUPS: readonly CuisineGroup[] = CUISINE_GROUPS;
