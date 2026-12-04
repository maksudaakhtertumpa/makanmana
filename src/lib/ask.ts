// Ask parsing helpers shared by the ask route: keyword fallback (basicParse)
// with Malay food words and typo tolerance, plus the Filters type.

export type Filters = {
	intent: "search" | "follow_up" | "off_topic" | "greeting" | "clarify";
	dish: string | null;
	cuisine: string | null;
	max_price: number | null;
	open_now: boolean;
	halal_min: "jakim" | "muslim_owned" | "any";
	radius_km: number;
	sort: "distance" | "rating" | "price";
	needs: string[];
	ref_index: number | null;
	clarify_question: string | null;
};

// Common misspellings of local dish words, normalised before matching.
const MISSPELLINGS: Record<string, string> = {
	dagging: "daging",
	"sup dagging": "sup daging",
	"ayam goring": "ayam goreng",
	"roti chennai": "roti canai",
	"roti chanai": "roti canai",
	nasikandar: "nasi kandar",
	briyiani: "briyani",
	maggi: "mee",
	kwayteow: "char kway teow",
	aiskrim: "ice cream",
};

export function normaliseQuestion(q: string): string {
	let out = q.toLowerCase();
	for (const [wrong, right] of Object.entries(MISSPELLINGS)) {
		out = out.replaceAll(wrong, right);
	}
	return out;
}

const DISH_WORDS =
	/(nasi lemak|nasi kandar|roti canai|ayam goreng|sup daging|burger|pizza|satay|laksa|char kway teow|bak kut teh|mee goreng|nasi goreng|roti|daging|ayam|burger|mee|noodle|soup|curry|laksa|kopi|coffee|tea|cake|sushi|dosa|briyani|biryani|thosai)/i;

const CUISINE_WORDS =
	/(malay|chinese|indian|western|fast food|mamak|japanese|korean|cafe|asian|middle eastern|arab)/i;

// Keyword fallback when ILMU is unavailable. Malay words + typos included.
export function basicParse(q: string, last: Filters | null): Filters {
	const n = normaliseQuestion(q);
	const f: Filters = {
		intent: "search",
		dish: null,
		cuisine: null,
		max_price: null,
		open_now: false,
		halal_min: last?.halal_min ?? "any",
		radius_km: last?.radius_km ?? 5,
		sort: "distance",
		needs: [],
		ref_index: null,
		clarify_question: null,
	};

		// Follow-up on the last search: a bare number ("20", "RM20") is a new
		// max price; "near me" / "open now" / "jakim" alone just tweak it.
		const trimmed = n.trim();
		if (last && (last.dish || last.cuisine || last.max_price)) {
			const num = trimmed.match(/^(?:rm\s?)?(\d+)$/);
		if (num) {
			f.intent = "follow_up";
			f.dish = last.dish;
			f.cuisine = last.cuisine;
			f.max_price = parseInt(num[1], 10);
			f.open_now = last.open_now;
			f.radius_km = last.radius_km;
			f.needs = last.needs;
			return f;
		}
		if (/^(near me|dekat sini|nearby)$/.test(trimmed)) {
			f.intent = "follow_up";
			f.dish = last.dish;
			f.cuisine = last.cuisine;
			f.max_price = last.max_price;
			f.open_now = last.open_now;
			f.radius_km = 3;
			f.needs = last.needs;
			return f;
		}
		if (/^(open now|buka sekarang)$/.test(trimmed)) {
			f.intent = "follow_up";
			f.dish = last.dish;
			f.cuisine = last.cuisine;
			f.max_price = last.max_price;
			f.open_now = true;
			f.radius_km = last.radius_km;
			f.needs = last.needs;
			return f;
		}
		if (/^(jakim|jakim only|jakim sahaja)$/.test(trimmed)) {
			f.intent = "follow_up";
			f.dish = last.dish;
			f.cuisine = last.cuisine;
			f.max_price = last.max_price;
			f.open_now = last.open_now;
			f.halal_min = "jakim";
			f.radius_km = last.radius_km;
			f.needs = last.needs;
			return f;
		}
	}

	const dish = n.match(DISH_WORDS);
	if (dish) f.dish = dish[0];
	const cuisine = n.match(CUISINE_WORDS);
	if (cuisine) f.cuisine = cuisine[0];
	if (/murah|cheap|budget|under rm|bawah rm/.test(n)) f.max_price = 10;
	const rm = n.match(/rm\s?(\d+)/);
	if (rm) f.max_price = parseInt(rm[1], 10);
	if (/buka sekarang|open now|buka now|now/.test(n)) f.open_now = true;
	if (/jakim/.test(n)) f.halal_min = "jakim";
	if (/dekat|near me|nearby|sini/.test(n)) f.radius_km = 3;
	if (/supper|late night|malam/.test(n)) f.needs = ["late"];
	if (!dish && !cuisine && !f.max_price && !/murah|cheap|jakim|open|buka|dekat|near|supper|malam|food|makan|hungry/.test(n)) {
		f.intent = "off_topic";
	}
	if (/^hai|^hi$|hello|salam|assalam/.test(n.trim())) f.intent = "greeting";
	if (/^(hungry|lapar)$/.test(n.trim())) {
		f.intent = "clarify";
		f.clarify_question = "What are you craving? Try \u201cnasi lemak under RM10\u201d.";
	}
	return f;
}

export function filtersToChips(f: Filters): { key: string; label: string }[] {
	const chips: { key: string; label: string }[] = [];
	if (f.dish) chips.push({ key: "dish", label: f.dish });
	if (f.cuisine) chips.push({ key: "cuisine", label: f.cuisine });
	if (f.max_price) chips.push({ key: "max_price", label: `\u2264 RM${f.max_price}` });
	if (f.open_now) chips.push({ key: "open_now", label: "Open now" });
	if (f.halal_min === "jakim") chips.push({ key: "halal_min", label: "JAKIM" });
	if (f.radius_km < 5) chips.push({ key: "radius_km", label: `\u2264 ${f.radius_km} km` });
	return chips;
}
