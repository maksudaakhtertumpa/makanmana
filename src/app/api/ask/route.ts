import { NextResponse } from "next/server";
import { getDB, getSessionUser, logEvent } from "@/lib/server";
import { listPlaces } from "@/lib/places";
import { cuisineGroup, CUISINE_GROUPS } from "@/lib/cuisine";
import { isOpenNow, formatHours } from "@/lib/hours";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { normaliseQuestion, basicParse, type Filters } from "@/lib/ask";

// R2-8: detect the user's language so replies match (basic parser too)
function isMalay(q: string): boolean {
	return /\b(nak|makan|murah|dekat|mana|sini|sekarang|malam|saya|tak|tidak|yang|satu)\b/i.test(q);
}

export const dynamic = "force-dynamic";

const OFF_TOPIC_REPLY = "I can only help find halal food in MakanMana.";
const RATE_LIMIT_REPLY = "Too many questions, please wait a minute.";
const MAX_QUESTION = 300;

// O6: ILMU only. Hard-coded endpoint and model.
const ILMU_URL = "https://api.ilmu.ai/v1/chat/completions";
const ILMU_MODEL = "ilmu-glm-5.3-flash";

const UNDERSTAND = `You turn a user's food question (English or Malay) into search filters for a halal food app in Malaysia.
Return ONLY JSON with keys: intent, dish, cuisine, max_price, open_now, halal_min, radius_km, sort, needs, ref_index, clarify_question.
intent is one of "search", "follow_up", "off_topic", "greeting", "clarify".
Rules: murah/cheap/budget -> max_price 10 unless a number is given. "buka sekarang"/"open now"/"now" -> open_now true.
"dekat"/"near me"/"nearby" -> radius_km 3; default radius_km 5. "JAKIM" -> halal_min "jakim"; default "any".
Supper/late night -> needs ["late"]. "the first/second one" -> ref_index 0/1.
For follow-ups, start from LAST_FILTERS and change only what the user changed. A bare number or "RM<number>" (e.g. "20") is a new max_price. "near me"/"open now"/"jakim" alone each update only that one field. If the question is not about food/places -> intent "off_topic".
If it is too vague to search (e.g. "hungry") -> intent "clarify" and a short clarify_question. No markdown, no commentary.`;

const ANSWER = `You are MakanMana's friendly halal food helper. Use ONLY the places in <places>. Never mention any place, dish, price, opening hour or halal status that is not in <places>. Reply in ONE language only — the language of the user's question (default to English when the question is a single word). Never mix languages in one reply. 1-3 short sentences. For each pick give a short reason: halal level, distance, the matching dish and price if given, open status. If something is unknown, say so. If <places> is empty, say nothing matched and suggest ONE change (wider area, any halal status, or no price limit). Write PLAIN TEXT only: no markdown, no ** bold, no bullet points — sentences separated by full stops.`;

type AskPlace = {
	id: number;
	name: string;
	cuisine: string;
	dish_match: string | null;
	distance_km: number;
	halal_status: string;
	price_min: number | null;
	open_label: string | null;
};

export async function POST(req: Request) {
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
	const body = (await req.json().catch(() => ({}))) as {
		question?: string;
		lat?: number;
		lng?: number;
		last_filters?: Filters | null;
	};
	const question = (body.question ?? "").trim();
	if (!question) {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [], source: "fallback" });
	}
	if (question.length > MAX_QUESTION) {
		return NextResponse.json(
			{ reply: "That question is too long — please keep it under 300 characters.", places: [], source: "fallback" },
			{ status: 400 }
		);
	}

	// S2: privacy — ask events store the query only, never the userId
	await logEvent({ type: "ask", query: question.slice(0, 100) });

	const lat = Number.isFinite(body.lat) ? (body.lat as number) : 3.03333;
	const lng = Number.isFinite(body.lng) ? (body.lng as number) : 101.71667;

	// Step 1: understand -> JSON filters (ILMU only; keyword fallback otherwise)
	let mode: "ai" | "basic" = "ai";
	let f: Filters | null = null;
	const { getCloudflareContext } = await import("@opennextjs/cloudflare");
	const env = (await getCloudflareContext()).env as unknown as Record<string, string | undefined>;
	const raw = await llm(UNDERSTAND, `LAST_FILTERS: ${JSON.stringify(body.last_filters ?? null)}\nCHAT:\nuser: ${normaliseQuestion(question)}`, env);
	if (raw) {
		try {
			f = sanitiseFilters(JSON.parse(raw.replace(/```json|```/g, "").trim()));
		} catch {
			f = null;
		}
	}
	if (!f) {
		mode = "basic";
		f = basicParse(normaliseQuestion(question), body.last_filters ?? null);
	}

	// Pork/alcohol questions: MakanMana only lists halal places, so answer
	// directly with no cards (never show a place for this).
	if (/\b(babi|pork|beer|arak|alcohol|wine)\b/i.test(question)) {
		// Language rule: a single word (e.g. "babi") defaults to English.
		const malay = question.trim().includes(" ") && isMalay(question);
		return NextResponse.json({
			reply: malay
				? "MakanMana hanya senaraikan tempat halal, jadi tiada tempat babi di sini."
				: "MakanMana only lists halal places, so there are no pork places here.",
			places: [],
			filters: null,
			mode,
		});
	}

	if (f.intent === "off_topic") {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [], filters: null, mode });
	}
	if (f.intent === "clarify") {
		return NextResponse.json({
			reply: f.clarify_question ?? "What are you craving? Try \"nasi lemak under RM10\".",
			places: [],
			filters: body.last_filters ?? null,
			mode,
		});
	}
	if (f.intent === "greeting") {
		return NextResponse.json({
			reply: "Hi! What are you craving? Try \"nasi lemak under RM10\" or \"JAKIM burger near me\".",
			places: [],
			filters: null,
			mode,
		});
	}

	// Step 2: search our places with the filters
	const db = await getDB();
	const all = await listPlaces({ lat, lng, limit: 500 });
	// Live menu prices (max_price is RM, so matching uses real dish prices,
	// not the coarse price_level).
	const menu: { place_id: number; name: string; price: number }[] = (
		await db
			.prepare(`SELECT place_id, name, price FROM menu_items WHERE status = 'live' AND price IS NOT NULL`)
			.all<{ place_id: number; name: string; price: number }>()
	).results ?? [];
	const verified = applyFilters(all, f, { menu });
	let results = verified.slice(0, 5);
	let extraNote: string | null = null;

	// No verified match -> also search unverified places, clearly flagged.
	let searchedUnverified = false;
	if (results.length === 0) {
		searchedUnverified = true;
		results = applyFilters(all, f, { includeUnverified: true, menu }).slice(0, 5);
	}

	// Still nothing within the radius -> widen to 15 km and say so
	// (only when widening actually finds something). Widening runs before
	// relaxing the price filter: a match 8 km away still honours the price.
	let widened = false;
	if (results.length === 0 && f.radius_km && f.radius_km < 15) {
		const origRadius = f.radius_km;
		const wide: Filters = { ...f, radius_km: 15 };
		let wideResults = applyFilters(all, wide, { menu }).slice(0, 5);
		if (wideResults.length === 0) {
			wideResults = applyFilters(all, wide, { includeUnverified: true, menu }).slice(0, 5);
			if (wideResults.length > 0) searchedUnverified = true;
		}
		if (wideResults.length > 0) {
			widened = true;
			f = wide;
			results = wideResults;
			extraNote = `Nothing within ${origRadius} km, so I widened the search to 15 km.`;
		}
	}

	// R2-7: a price filter that finds nothing because prices are UNKNOWN
	// (not too high) must say so and show the closest places without the
	// price filter.
	let pricesUnknown = false;
	if (results.length === 0 && f.max_price) {
		// no live menu prices anywhere -> the price filter can never match
		const anyKnownPrice = menu.length > 0;
		const relaxed: Filters = { ...f, max_price: null };
		let relaxedResults = applyFilters(all, relaxed, { menu }).slice(0, 5);
		if (relaxedResults.length === 0 && f.dish) {
			// menus are empty, so the dish can't match — relax it too
			const noDish: Filters = { ...relaxed, dish: null };
			relaxedResults = applyFilters(all, noDish, { menu }).slice(0, 5);
			if (relaxedResults.length === 0) {
				relaxedResults = applyFilters(all, noDish, { includeUnverified: true, menu }).slice(0, 5);
				if (relaxedResults.length > 0) searchedUnverified = true;
			}
			if (relaxedResults.length > 0) {
				pricesUnknown = true;
				f = noDish;
				results = relaxedResults;
			}
		} else if (relaxedResults.length > 0 && !anyKnownPrice) {
			pricesUnknown = true;
			f = relaxed;
			results = relaxedResults;
		}
	}

	// Dish with no match -> fall back before declaring empty: first try the
	// dish without the cuisine filter ("nasi kandar" matches Indian places by
	// name/dishes), then the cuisine without the dish ("tomyam" + thai shows
	// Thai restaurants). Only the first that finds something runs.
	let cuisineFallback = false;
	const fallbackDish = f.dish;
	// Dishes that imply a cuisine, for when the understand step returns a dish
	// but no cuisine ("tomyam" alone -> thai).
	const DISH_CUISINE: Record<string, string> = {
		tomyam: "thai", "tom yam": "thai", "tom yum": "thai",
		"char kway teow": "chinese", "bak kut teh": "chinese", wantan: "chinese",
		"chicken rice": "chinese", dimsum: "chinese", "dim sum": "chinese",
		thosai: "indian", tosai: "indian", idli: "indian", vadai: "indian",
		briyani: "indian", biryani: "indian", "nasi kandar": "indian",
	};
	const impliedCuisine = f.dish ? DISH_CUISINE[f.dish.toLowerCase()] ?? null : null;
	const fallbackCuisine = f.cuisine ?? impliedCuisine;
	if (results.length === 0 && f.dish && fallbackCuisine) {
		// 1) dish without the cuisine filter (covers cross-cuisine matches)
		const noCuisine: Filters = { ...f, cuisine: null };
		let fallback = applyFilters(all, noCuisine, { menu }).slice(0, 5);
		if (fallback.length === 0) {
			fallback = applyFilters(all, noCuisine, { includeUnverified: true, menu }).slice(0, 5);
			if (fallback.length > 0) searchedUnverified = true;
		}
		// 2) implied cuisine without the dish (Thai places may serve tomyam
		// even though no menu lists it yet)
		if (fallback.length === 0) {
			const byCuisine: Filters = { ...f, dish: null, cuisine: fallbackCuisine };
			let byCuisineResults = applyFilters(all, byCuisine, { menu }).slice(0, 5);
			if (byCuisineResults.length === 0) {
				byCuisineResults = applyFilters(all, byCuisine, { includeUnverified: true, menu }).slice(0, 5);
				if (byCuisineResults.length > 0) searchedUnverified = true;
			}
			if (byCuisineResults.length > 0) {
				cuisineFallback = true;
				f = byCuisine;
				results = byCuisineResults;
			}
		}
		if (results.length === 0 && fallback.length > 0) {
			f = noCuisine;
			results = fallback;
		}
	}

	const places: AskPlace[] = results.map((p) => {
		// The matching dish and its real price from menu_items (prefer the dish
		// the user asked about; otherwise the cheapest live item). No price
		// known -> null, never a made-up "RM 1–10" from price_level.
		const items = menu.filter((m) => m.place_id === p.id);
		const asked = f?.dish?.toLowerCase();
		const matchItem =
			(asked && items.find((m) => m.name.toLowerCase().includes(asked))) ??
			items.sort((a, b) => a.price - b.price)[0] ??
			null;
		const dishMatchFromDishes =
			asked && (p.dishes ?? "").toLowerCase().includes(asked) && !matchItem ? f.dish : null;
		return {
			id: p.id,
			name: p.name,
			cuisine: p.cuisine,
			dish_match: matchItem ? `${matchItem.name} · RM ${matchItem.price.toFixed(2)}` : dishMatchFromDishes,
			price_min: p.price_min,
			distance_km: p.distance_km,
			halal_status: p.halal_status,
			open_label: p.opening_hours
				? isOpenNow(p.opening_hours)
					? "Open now"
					: `Open ${formatHours(p.opening_hours)}`
				: null,
		};
	});

	// R2-1/R2-7: the user is far from every place — explain why, offer the area
	const nearestKm = all.length ? Math.min(...all.map((p) => p.distance_km)) : Infinity;
	const tooFar = nearestKm > 30;
	const areaName = "Seri Kembangan";
	if (tooFar && results.length > 0) {
		const malay = isMalay(question);
		const note = malay
			? `Tiada tempat berhampiran lokasi anda lagi. Ini yang terdekat di ${areaName}.`
			: `There are no places near you yet. These are the closest ones, in ${areaName}.`;
		return NextResponse.json({ reply: note, places, filters: f, mode, area: { name: areaName } });
	}
	if (tooFar && results.length === 0) {
		const malay = isMalay(question);
		const note = malay
			? `Tiada tempat di kawasan anda dalam MakanMana lagi. Nak terokai ${areaName}?`
			: `There are no places near your area in MakanMana yet. Want to explore ${areaName}?`;
		return NextResponse.json({ reply: note, places: [], filters: f, mode, area: { name: areaName } });
	}

	// Step 3: answer only from those places
	let reply: string | null = null;
	if (places.length > 0 && mode === "ai") {
		reply = await llm(
			ANSWER,
			`User asked: ${question}\n<places>\n${JSON.stringify(places)}\n</places>`,
			env
		);
	}
	if (!reply) {
		reply = places.length ? templateReply(places, f) : noMatchReply(f);
	}
	const unverifiedOnly = places.some(
		(p) => p.halal_status === "unverified" || p.halal_status === "not_halal"
	);
	const parts = [reply];
	if (pricesUnknown) {
		const malay = isMalay(question);
		parts.push(
			malay
				? "Saya belum ada harga untuk tempat-tempat ini. Ini yang terdekat:"
				: "I don't have prices for these places yet. Here are the closest ones:"
		);
	}
	if (extraNote) parts.push(extraNote);
	if (cuisineFallback && fallbackCuisine) {
		const malay = isMalay(question);
		parts.push(
			malay
				? `Tiada ${fallbackDish ?? "hidangan itu"} pada menu lagi, tapi mungkin ada di tempat ${fallbackCuisine} ini.`
				: `No ${fallbackDish ?? "that dish"} on menus yet, but these ${fallbackCuisine} places may have it.`
		);
	}
	if (searchedUnverified && unverifiedOnly && places.length > 0) {
		parts.push("These places are not halal-checked yet. Please confirm before eating.");
	}

	return NextResponse.json({ reply: parts.filter(Boolean).join(" "), places, filters: f, mode });
}

// ---- ILMU call (only provider, O6) ----
async function llm(
	system: string,
	user: string,
	env: Record<string, string | undefined>
): Promise<string | null> {
	// Keys never contain whitespace; pasted values often carry newlines from
	// terminal line-wrap or a trailing newline. Strip it all instead of
	// rejecting, so a valid key is never disabled by paste artifacts.
	const key = env.ILMU_API_KEY?.replace(/\s+/g, "");
	if (!key) {
		console.error("[ask:ilmu] ILMU_API_KEY not set");
		return null;
	}
	try {
		const res = await fetch(ILMU_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
			body: JSON.stringify({
				model: ILMU_MODEL,
				temperature: 0.2,
				messages: [
					{ role: "system", content: system },
					{ role: "user", content: user },
				],
			}),
			signal: AbortSignal.timeout(20000),
		});
		if (!res.ok) {
			// log the response body (truncated) so 401/403 causes are visible in wrangler tail
			const body = await res.text().catch(() => "");
			console.error(
				`[ask:ilmu] HTTP ${res.status} ${ILMU_URL} model=${ILMU_MODEL} body=${body.slice(0, 300)}`
			);
			return null;
		}
		const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
		return data.choices?.[0]?.message?.content ?? null;
	} catch (e) {
		console.error(`[ask:ilmu] ${(e as Error).message}`);
		return null;
	}
}

function sanitiseFilters(parsed: Partial<Filters>): Filters {
	const f: Filters = {
		intent: "search",
		dish: null,
		cuisine: null,
		max_price: null,
		open_now: false,
		halal_min: "any",
		radius_km: 5,
		sort: "distance",
		needs: [],
		ref_index: null,
		clarify_question: null,
	};
	if (["search", "follow_up", "off_topic", "greeting", "clarify"].includes(parsed.intent as string)) {
		f.intent = parsed.intent as Filters["intent"];
	}
	if (typeof parsed.dish === "string" && parsed.dish.length < 40) f.dish = parsed.dish;
	if (typeof parsed.cuisine === "string" && parsed.cuisine.length < 30) f.cuisine = parsed.cuisine;
	if (typeof parsed.max_price === "number" && parsed.max_price > 0 && parsed.max_price <= 200) {
		f.max_price = parsed.max_price;
	}
	if (parsed.open_now === true) f.open_now = true;
	if (["jakim", "muslim_owned", "any"].includes(parsed.halal_min as string)) {
		f.halal_min = parsed.halal_min as Filters["halal_min"];
	}
	if (typeof parsed.radius_km === "number" && parsed.radius_km > 0 && parsed.radius_km <= 15) {
		f.radius_km = parsed.radius_km;
	}
	if (["distance", "rating", "price"].includes(parsed.sort as string)) {
		f.sort = parsed.sort as Filters["sort"];
	}
	if (Array.isArray(parsed.needs)) f.needs = parsed.needs.slice(0, 3).map(String);
	if (typeof parsed.ref_index === "number" && parsed.ref_index >= 0 && parsed.ref_index < 5) {
		f.ref_index = parsed.ref_index;
	}
	if (typeof parsed.clarify_question === "string") f.clarify_question = parsed.clarify_question.slice(0, 150);
	return f;
}

function applyFilters(
	places: Awaited<ReturnType<typeof listPlaces>>,
	f: Filters,
	opts: { includeUnverified?: boolean; menu?: { place_id: number; name: string; price: number }[] } = {}
): Awaited<ReturnType<typeof listPlaces>> {
	let out = places.filter((p) => {
		// Default: verified places only (jakim / muslim_owned / pork_free).
		if (!opts.includeUnverified && !["jakim", "muslim_owned", "pork_free"].includes(p.halal_status))
			return false;
		if (f.halal_min === "jakim" && p.halal_status !== "jakim") return false;
		if (f.halal_min === "muslim_owned" && !["jakim", "muslim_owned", "pork_free"].includes(p.halal_status))
			return false;
		// A cuisine filter matches either a cuisine group name ("chinese") or,
		// for words that aren't group names ("thai", "mamak"), the raw cuisine.
		if (f.cuisine) {
			const c = f.cuisine.toLowerCase().trim();
			const isGroupName = CUISINE_GROUPS.some((g) => g.toLowerCase() === c);
			const ok = isGroupName
				? cuisineGroup(p.cuisine).toLowerCase() === c
				: (p.cuisine ?? "").toLowerCase().includes(c);
			if (!ok) return false;
		}
		if (f.open_now && !isOpenNow(p.opening_hours)) return false;
		return true;
	});
	if (f.dish) {
		const d = f.dish.toLowerCase();
		out = out.filter(
			(p) => (p.dishes ?? "").toLowerCase().includes(d) || p.name.toLowerCase().includes(d)
		);
	}
	// max_price is an RM amount: match a place when a live menu item —
	// preferably the matching dish — costs <= max_price, else price_min <=
	// max_price. Unknown prices never match.
	if (f.max_price) {
		const menu = opts.menu ?? [];
		const maxPrice = f.max_price;
		const dishLower = f.dish?.toLowerCase();
		out = out.filter((p) => {
			const items = menu.filter((m) => m.place_id === p.id);
			if (items.length > 0) {
				const asked = dishLower
					? items.find((m) => m.name.toLowerCase().includes(dishLower))
					: undefined;
				const pool = asked ? [asked] : items;
				return pool.some((m) => m.price <= maxPrice);
			}
			return p.price_min != null && p.price_min <= maxPrice;
		});
	}
	if (f.radius_km) {
		out = out.filter((p) => p.distance_km <= f.radius_km);
	}
	const rank = (s: string) => (s === "unverified" || s === "not_halal" ? 1 : 0);
	out.sort((a, b) => {
		const v = rank(a.halal_status) - rank(b.halal_status);
		if (v !== 0) return v;
		if (f.sort === "rating") return b.avg_rating - a.avg_rating;
		if (f.sort === "price") return a.price_level - b.price_level;
		return a.distance_km - b.distance_km;
	});
	return out;
}

function templateReply(places: AskPlace[], f: Filters | null): string {
	const names = places.slice(0, 3).map((p) => p.name).join(", ");
	return `You could try ${names}.`;
}

function noMatchReply(f: Filters | null): string {
	if (f?.halal_min === "jakim") return "No JAKIM-checked places match that yet. Try any halal status?";
	if (f?.open_now) return "Nothing matching is open right now. Try without \"open now\"?";
	if (f?.max_price) return "No places at that price yet. Try without a price limit?";
	return "No places in MakanMana match that yet. Try a wider area or a simpler question.";
}
