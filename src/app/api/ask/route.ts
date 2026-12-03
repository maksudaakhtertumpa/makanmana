import { NextResponse } from "next/server";
import { getDB, getSessionUser, logEvent } from "@/lib/server";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { listPlaces } from "@/lib/places";
import { cuisineGroup } from "@/lib/cuisine";
import { isOpenNow, formatHours, HOURS_UNKNOWN } from "@/lib/hours";

export const runtime = "nodejs";

// System prompt from the build plan.
const SYSTEM_PROMPT = `You are MakanMana's search helper. Use ONLY the places in <places>. Never mention any place, dish, price or halal status that is not in <places>. Do NOT invent prices or opening hours: only mention a price or opening time if it is given for that place in <places>. If <places> is empty, say no matching places were found. Reply in the user's language (English or Malay), in 1 to 3 short sentences, and refer to places by their exact name.`;

const OFF_TOPIC_REPLY = "I can only help find halal places in MakanMana.";

// Common misspellings of local dish words, normalised before matching.
const MISSPELLINGS: Record<string, string> = {
	dagging: "daging", "sup dagging": "sup daging", "ayam goring": "ayam goreng",
	"nasi lemak": "nasi lemak", "roti chennai": "roti canai", "roti chanai": "roti canai",
	"nasikandar": "nasi kandar", "briyiani": "briyani", "maggi": "mee",
	"thosai": "thosai", "kwayteow": "char kway teow", "aiskrim": "ice cream",
};

function normaliseQuestion(q: string): string {
	let out = q.toLowerCase();
	for (const [wrong, right] of Object.entries(MISSPELLINGS)) {
		out = out.replaceAll(wrong, right);
	}
	return out;
}

const FOOD_WORDS =
	/(makan|food|halal|nasi|mee|roti|satay|ayam|rice|noodle|bread|chicken|beef|cheap|murah|sedap|delicious|open|buka|tutup|dekat|near|jauh|far|km|price|harga|rm|restaurant|restoran|kedai|cafe|mcd|kfc|breakfast|lunch|dinner|supper|malam|pagi|minum|drink|kopi|coffee|cuisine|indian|chinese|malay|western|fast|burger|jakim|lemak|kandar|supper|daging|goreng|sup)/i;

type Filters = {
	cuisine?: string;
	max_price?: number;
	open_now?: boolean;
	max_km?: number;
	halal_status?: string;
};

type ReplySource = "ilmu" | "gemini" | "fallback";

const MAX_QUESTION = 300;
const RATE_LIMIT_REPLY = "Too many questions, please wait a minute.";

export async function POST(req: Request) {
	// S1: rate limit first — never call ILMU when limited
	const ip = clientIp(req);
	const perMinute = await checkRateLimit("ask-min", ip, 10, 60);
	if (!perMinute.allowed) {
		return NextResponse.json({ reply: RATE_LIMIT_REPLY, places: [], source: "rate-limited" });
	}
	const perDay = await checkRateLimit("ask-day", ip, 100, 86400);
	if (!perDay.allowed) {
		return NextResponse.json({ reply: RATE_LIMIT_REPLY, places: [], source: "rate-limited" });
	}

	const user = await getSessionUser();
	const body = (await req.json().catch(() => ({}))) as { question?: string };
	const question = (body.question ?? "").trim();
	if (!question) {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [], source: "fallback" });
	}
	if (question.length > MAX_QUESTION) {
		return NextResponse.json(
			{
				reply: "That question is too long — please keep it under 300 characters.",
				places: [],
				source: "fallback",
			},
			{ status: 400 }
		);
	}
	const language = user?.language === "ms" ? "ms" : "en";

	// S2: privacy — ask events store the query only, never the userId
await logEvent({ type: "ask", query: question.slice(0, 100) });

	// Off-topic guard before spending an AI call (misspellings normalised)
	if (!FOOD_WORDS.test(normaliseQuestion(question))) {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [], source: "fallback" });
	}

	const db = await getDB();

	// Step 1: model turns the question into JSON filters (never answers itself)
	const filterResult = await extractFilters(question, language).catch((e) => {
		logAiError("filter-extraction", e);
		return null;
	});
	const filters = filterResult?.filters ?? ({} as Filters);
	const aiAvailable = filterResult !== null;

	// Step 2: query D1 with those filters, at most 5 places
	let places = await listPlaces({
		cuisine: filters.cuisine,
		max_price: filters.max_price,
		open_now: filters.open_now,
		max_km: filters.max_km,
		halal_status: filters.halal_status,
		limit: 5,
	});

	let matchedBy = "filters";
	// When the AI is down (or the filters matched nothing), fall back to
	// matching the question's words against names, dishes and cuisine.
	// When the AI is down, always prefer keyword matches (names, dishes,
	// cuisine groups) over "nothing found" — the closest unverified places
	// still help, with the not-halal-checked note in the reply. The honest
	// empty answer is only for zero matches anywhere.
	if (!aiAvailable || (places.length === 0 && hasAnyFilter(filters))) {
		const all = await listPlaces({ limit: 60 });
		const keyword = keywordMatch(question, all);
		if (keyword.length > 0) {
			places = keyword.slice(0, 5);
			matchedBy = "keywords";
		} else if (!aiAvailable) {
			// AI down and the question's words match nothing: nearest places
			// would be a non-answer, so say so honestly
			places = [];
		}
	}

	// verified places (jakim, muslim_owned, pork_free) first in the results
	const verifiedFirst = [...places].sort((a, b) => {
		const rank = (s: string) => (s === "unverified" || s === "not_halal" ? 1 : 0);
		return rank(a.halal_status) - rank(b.halal_status);
	});
	const results = verifiedFirst.slice(0, 5);

	// Step 3: short reply from the results only
	let reply: string;
	let source: ReplySource;
	if (results.length === 0) {
		reply = "No checked places match that yet.";
		source = "fallback";
	} else {
		const ai = await writeReply(question, language, results).catch((e) => {
			logAiError("reply-writing", e);
			return null;
		});
		if (ai) {
			reply = dropUnknownPlaceNames(ai.text, results);
			source = ai.source;
		} else {
			reply = buildFallbackReply(question, language, results);
			source = "fallback";
		}
	}

	return NextResponse.json({ reply, places: toCards(results), source, matchedBy });
}

function hasAnyFilter(f: Filters) {
	return !!(f.cuisine || f.max_price || f.open_now || f.max_km || f.halal_status);
}

// Fallback reply: relate to the question by matched words, then distance.
// Never invents price or hours; calls out unverified-only results.
function buildFallbackReply(
	question: string,
	language: string,
	places: Awaited<ReturnType<typeof listPlaces>>
): string {
	const names = places.slice(0, 3).map((p) => p.name).join(", ");
	const unverifiedOnly = places.every(
		(p) => p.halal_status === "unverified" || p.halal_status === "not_halal"
	);
	const suffix = unverifiedOnly ? " These places are not halal-checked yet." : "";
	return language === "ms"
		? `Boleh cuba ${names}.${suffix}`
		: `You could try ${names}.${suffix}`;
}

// Match question words against place names, dishes and cuisine.
// Dish words that imply a cuisine group, so "roti canai" matches Indian /
// mamak places even when those exact words appear nowhere in the place row.
const DISH_SYNONYMS: Record<string, string[]> = {
	roti: ["indian"], canai: ["indian"], dosa: ["indian"], thosai: ["indian"],
	briyani: ["indian"], biryani: ["indian"], curry: ["indian"], mamak: ["indian"],
	"nasi lemak": ["malay"], rendang: ["malay"], satay: ["malay"],
	"mee goreng": ["malay", "chinese"], "nasi goreng": ["malay", "chinese"],
	laksa: ["chinese", "malay"], dim: ["chinese"], dumpling: ["chinese"],
	"char kway teow": ["chinese"], "bak kut teh": ["chinese"],
	"nasi kandar": ["indian"], burger: ["fast food", "western"],
	fries: ["fast food"], pizza: ["western"], pasta: ["western"],
	spaghetti: ["western"], steak: ["western"], kebab: ["middle eastern"],
	shawarma: ["middle eastern"], sushi: ["japanese & korean"],
	ramen: ["japanese & korean"], korean: ["japanese & korean"],
	kopi: ["cafe & dessert"], coffee: ["cafe & dessert"], cake: ["cafe & dessert"],
	dessert: ["cafe & dessert"],
	// local dish words
	daging: ["malay", "indian"], sup: ["malay", "chinese"], "ayam goreng": ["malay", "fast food"],
	ayam: ["malay", "fast food"], "goreng": ["malay"], "mee sup": ["chinese"],
};

function keywordMatch(
	question: string,
	places: Awaited<ReturnType<typeof listPlaces>>
): Awaited<ReturnType<typeof listPlaces>> {
	const stop = new Set([
		"where", "can", "i", "eat", "the", "a", "an", "is", "are", "near", "me", "now",
		"open", "cheap", "murah", "dekat", "sini", "mana", "makan", "saya", "cuba",
		"and", "or", "to", "in", "for", "with", "some", "any", "please", "cari",
	]);
	const q = normaliseQuestion(question);
	const words = q
		.split(/[^a-z0-9]+/)
		.filter((w) => w.length > 2 && !stop.has(w));

	// dish-word synonyms -> cuisine groups to match against
	const groups = new Set<string>();
	for (const [phrase, gs] of Object.entries(DISH_SYNONYMS)) {
		if (q.includes(phrase)) gs.forEach((g) => groups.add(g));
	}

	if (words.length === 0 && groups.size === 0) return [];
	const scored = places
		.map((p) => {
			const haystack = `${p.name} ${p.dishes ?? ""} ${p.cuisine}`.toLowerCase();
			let score = 0;
			for (const w of words) {
				if (haystack.includes(w)) score += 2;
			}
			if (groups.size > 0) {
				const placeGroup = cuisineGroup(p.cuisine).toLowerCase();
				for (const g of groups) {
					if (placeGroup === g || p.cuisine.toLowerCase().includes(g)) score += 1;
				}
			}
			return { p, score };
		})
		.filter((s) => s.score > 0);
	if (scored.length === 0) return [];
	scored.sort((a, b) => b.score - a.score || a.p.distance_km - b.p.distance_km);
	return scored.map((s) => s.p);
}

// price only when the place has one (CSV import writes 0 = unknown)
function placePrice(level: number): string {
	return level >= 1 && level <= 3 ? ["", "RM 1–10", "RM 10–30", "RM 30+"][level] : "";
}

function toCards(places: Awaited<ReturnType<typeof listPlaces>>) {
	return places.map((p) => ({
		id: p.id,
		name: p.name,
		photo_url: p.photo_url,
		cuisine: p.cuisine,
		distance_km: p.distance_km,
		price: placePrice(p.price_level),
		halal_status: p.halal_status,
		open_now: isOpenNow(p.opening_hours),
	}));
}

// Log AI failures to wrangler tail (never include the key).
function logAiError(stage: string, err: unknown) {
	const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
	console.error(`[ask:${stage}] ${msg}`);
}

// ---- AI calls (ILMU primary, Gemini optional fallback) ----
// ILMU API: POST https://api.ilmu.ai/v1/chat/completions, Bearer ILMU_API_KEY,
// model ilmu-glm-5.3-flash, OpenAI-compatible messages format.

async function aiComplete(prompt: string, system: string): Promise<{ text: string; source: ReplySource }> {
	const { getCloudflareContext } = await import("@opennextjs/cloudflare");
	const env = (await getCloudflareContext()).env as unknown as Record<string, string | undefined>;

	const ilmuKey = env.ILMU_API_KEY;
	if (!ilmuKey) {
		logAiError("ilmu", "ILMU_API_KEY secret is not set");
		throw new Error("ILMU_API_KEY not set");
	}
	// reject keys with whitespace/quotes early: a pasted token with a space
	// breaks the Bearer header and ILMU answers 401 invalid_api_key
	if (/\s/.test(ilmuKey) || ilmuKey.includes('"')) {
		logAiError("ilmu", `ILMU_API_KEY has invalid characters (len=${ilmuKey.length}) — paste only the key token, no labels, spaces or quotes`);
		throw new Error("ILMU_API_KEY invalid format");
	}
	const res = await fetch("https://api.ilmu.ai/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${ilmuKey}`,
		},
		body: JSON.stringify({
			model: "ilmu-glm-5.3-flash",
			messages: [
				{ role: "system", content: system },
				{ role: "user", content: prompt },
			],
			temperature: 0.2,
			max_tokens: 300,
		}),
	}).catch((e: unknown) => {
		logAiError("ilmu-network", e);
		throw e;
	});
	if (!res.ok) {
		const body = await res.text().catch(() => "");
		logAiError("ilmu-http", `HTTP ${res.status} ${body.slice(0, 300)}`);
		throw new Error(`ILMU HTTP ${res.status}`);
	}
	const data = (await res.json().catch(() => null)) as {
		choices?: { message?: { content?: string } }[];
	} | null;
	const text = data?.choices?.[0]?.message?.content;
	if (!text) {
		logAiError("ilmu-empty", "no choices[0].message.content in response");
		throw new Error("ILMU empty response");
	}
	return { text, source: "ilmu" };
}

const FILTERS_SYSTEM = `You convert a food-search question into JSON filters. Output ONLY minified JSON, no markdown, in this exact shape: {"cuisine": string|null, "max_price": 1|2|3|null, "open_now": boolean|null, "max_km": number|null, "halal_status": "jakim"|"muslim_owned"|"pork_free"|"unverified"|null}. cuisine must be one of the user's words matched to a simple cuisine name like "malay", "indian", "chinese", "western", "fast food". Never invent extra keys.`;

async function extractFilters(
	question: string,
	_language: string
): Promise<{ filters: Filters }> {
	const { text } = await aiComplete(
		`Question: "${question}". Available cuisines in the database: malay, indian, chinese, western, fast food.`,
		FILTERS_SYSTEM
	);
	const jsonText = text.replace(/```json|```/g, "").trim();
	const parsed = JSON.parse(jsonText) as Filters;
	const out: Filters = {};
	if (typeof parsed.cuisine === "string" && parsed.cuisine.length < 30) out.cuisine = parsed.cuisine;
	if ([1, 2, 3].includes(parsed.max_price as number)) out.max_price = parsed.max_price;
	if (typeof parsed.open_now === "boolean") out.open_now = parsed.open_now;
	if (typeof parsed.max_km === "number" && parsed.max_km > 0 && parsed.max_km <= 10)
		out.max_km = parsed.max_km;
	if (
		["jakim", "muslim_owned", "pork_free", "unverified"].includes(parsed.halal_status as string)
	)
		out.halal_status = parsed.halal_status;
	return { filters: out };
}

function placeLines(places: Awaited<ReturnType<typeof listPlaces>>): string {
	return places
		.map((p) => {
			const bits = [`- ${p.name} | cuisine: ${p.cuisine || "unknown"}`];
			const price = placePrice(p.price_level);
			bits.push(price ? `| price: ${price}` : "| price: unknown");
			bits.push(`| halal: ${p.halal_status}`);
			bits.push(
				p.opening_hours
					? `| ${isOpenNow(p.opening_hours) ? "open now" : "currently closed"} (hours: ${formatHours(p.opening_hours)})`
					: "| hours: unknown"
			);
			bits.push(`| ${p.distance_km} km away`);
			return bits.join(" ");
		})
		.join("\n");
}

async function writeReply(
	question: string,
	language: string,
	places: Awaited<ReturnType<typeof listPlaces>>
): Promise<{ text: string; source: ReplySource }> {
	const result = await aiComplete(
		`Question (language: ${language === "ms" ? "Malay" : "English"}): "${question}"\n<places>\n${placeLines(places)}\n</places>`,
		SYSTEM_PROMPT
	);
	return { text: result.text.trim(), source: result.source };
}

// Step 5: drop any place name in the reply that is not in the D1 results
function dropUnknownPlaceNames(reply: string, places: { name: string }[]): string {
	const known = new Set(places.map((p) => p.name.toLowerCase()));
	const mentionsKnown = [...known].some((n) => reply.toLowerCase().includes(n));
	if (!mentionsKnown && places.length > 0) {
		const names = places.slice(0, 3).map((p) => p.name).join(", ");
		return `You could try ${names}.`;
	}
	return reply;
}
