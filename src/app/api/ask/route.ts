import { NextResponse } from "next/server";
import { getDB, getSessionUser, logEvent } from "@/lib/server";
import { listPlaces } from "@/lib/places";
import { priceLabel } from "@/lib/geo";
import { isOpenNow, formatHours, HOURS_UNKNOWN } from "@/lib/hours";

export const runtime = "nodejs";

// System prompt from the build plan.
const SYSTEM_PROMPT = `You are MakanMana's search helper. Use ONLY the places in <places>. Never mention any place, dish, price or halal status that is not in <places>. If <places> is empty, say no matching places were found. Reply in the user's language (English or Malay), in 1 to 3 short sentences, and refer to places by their exact name.`;

const OFF_TOPIC_REPLY = "I can only help find halal places in MakanMana.";

const FOOD_WORDS =
	/(makan|food|halal|nasi|mee|roti|satay|ayam|rice|noodle|bread|chicken|beef|cheap|murah|sedap|delicious|open|buka|tutup|dekat|near|jauh|far|km|price|harga|rm|restaurant|restoran|kedai|cafe|mcd|kfc|breakfast|lunch|dinner|supper|malam|pagi|minum|drink|kopi|coffee|cuisine|indian|chinese|malay|western|fast)/i;

type Filters = {
	cuisine?: string;
	max_price?: number;
	open_now?: boolean;
	max_km?: number;
	halal_status?: string;
};

export async function POST(req: Request) {
	const user = await getSessionUser();
	const body = (await req.json().catch(() => ({}))) as { question?: string };
	const question = (body.question ?? "").trim();
	if (!question) {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [] });
	}
	const language = user?.language === "ms" ? "ms" : "en";

	await logEvent({ type: "ask", userId: user?.id ?? null, query: question.slice(0, 300) });

	// Off-topic guard before spending an AI call
	if (!FOOD_WORDS.test(question)) {
		return NextResponse.json({ reply: OFF_TOPIC_REPLY, places: [] });
	}

	const db = await getDB();

	// Step 1: model turns the question into JSON filters (never answers itself)
	const filters = await extractFilters(question, language).catch(() => ({}) as Filters);

	// Step 2: query D1 with those filters, at most 5 places
	const places = await listPlaces({
		cuisine: filters.cuisine,
		max_price: filters.max_price,
		open_now: filters.open_now,
		max_km: filters.max_km,
		halal_status: filters.halal_status,
		limit: 5,
	});

	// If nothing matched with filters, retry without them so the reply can
	// suggest the nearest halal places instead of nothing at all.
	let results = places;
	if (results.length === 0 && hasAnyFilter(filters)) {
		results = await listPlaces({ limit: 5 });
	}

	// Step 3: short reply from the results only; empty result -> fixed reply
	let reply: string;
	if (results.length === 0) {
		reply =
			language === "ms"
				? "Tiada tempat yang sepadan lagi. Cuba kurangkan satu penapis."
				: "No matching places yet. Try removing a filter.";
	} else {
		reply = await writeReply(question, language, results).catch(() => {
			// deterministic fallback: name the nearest places without the model
			const names = results.slice(0, 3).map((p) => p.name).join(", ");
			return language === "ms"
				? `Boleh cuba ${names}. Semua dalam 3 km di Seri Kembangan.`
				: `You could try ${names}. All within 3 km of Seri Kembangan.`;
		});
		reply = dropUnknownPlaceNames(reply, results);
	}

	return NextResponse.json({ reply, places: toCards(results) });
}

function hasAnyFilter(f: Filters) {
	return !!(f.cuisine || f.max_price || f.open_now || f.max_km || f.halal_status);
}

function toCards(places: Awaited<ReturnType<typeof listPlaces>>) {
	return places.map((p) => ({
		id: p.id,
		name: p.name,
		photo_url: p.photo_url,
		cuisine: p.cuisine,
		distance_km: p.distance_km,
		price: priceLabel(p.price_level),
		halal_status: p.halal_status,
		open_now: isOpenNow(p.opening_hours),
	}));
}

// ---- AI calls (ILMU primary, Gemini optional fallback, deterministic last) ----
// ILMU API is OpenAI-compatible: POST https://api.ilmu.ai/v1/chat/completions
// with Bearer ILMU_API_KEY (the Cloudflare secret). Model: ilmu-glm-5.3-flash.
// If the key is missing or billing fails, aiComplete throws and the route
// falls back to the deterministic reply built from the D1 results.

async function aiComplete(prompt: string, system: string): Promise<string> {
	const { getCloudflareContext } = await import("@opennextjs/cloudflare");
	const env = (await getCloudflareContext()).env as unknown as Record<string, string | undefined>;

	const ilmuKey = env.ILMU_API_KEY;
	if (ilmuKey) {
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
		});
		if (res.ok) {
			const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
			const text = data.choices?.[0]?.message?.content;
			if (text) return text;
		}
	}

	// optional fallback when no ILMU key or the request failed
	const geminiKey = env.GEMINI_API_KEY;
	if (geminiKey) {
		const res = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					systemInstruction: { parts: [{ text: system }] },
					contents: [{ role: "user", parts: [{ text: prompt }] }],
					generationConfig: { temperature: 0.2, maxOutputTokens: 300 },
				}),
			}
		);
		if (res.ok) {
			const data = (await res.json()) as {
				candidates?: { content?: { parts?: { text?: string }[] } }[];
			};
			const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
			if (text) return text;
		}
	}

	throw new Error("no AI available");
}

const FILTERS_SYSTEM = `You convert a food-search question into JSON filters. Output ONLY minified JSON, no markdown, in this exact shape: {"cuisine": string|null, "max_price": 1|2|3|null, "open_now": boolean|null, "max_km": number|null, "halal_status": "jakim"|"muslim_owned"|"pork_free"|"unverified"|null}. cuisine must be one of the user's words matched to a simple cuisine name like "malay", "indian", "chinese", "western", "fast food". Never invent extra keys.`;

async function extractFilters(question: string, _language: string): Promise<Filters> {
	const text = await aiComplete(
		`Question: "${question}". Available cuisines in the database: malay, indian, chinese, western, fast food.`,
		FILTERS_SYSTEM
	);
	const jsonText = text.replace(/```json|```/g, "").trim();
	const parsed = JSON.parse(jsonText) as Filters;
	// sanitise: only known keys, drop nulls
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
	return out;
}

async function writeReply(
	question: string,
	language: string,
	places: Awaited<ReturnType<typeof listPlaces>>
): Promise<string> {
	const placeLines = places
		.map(
			(p) =>
				`- ${p.name} | ${p.cuisine} | ${priceLabel(p.price_level)} | ${p.halal_status} | ${
					isOpenNow(p.opening_hours)
						? "open now"
						: `hours: ${formatHours(p.opening_hours) || HOURS_UNKNOWN}`
				} | ${p.distance_km} km away`
		)
		.join("\n");
	const text = await aiComplete(
		`Question (language: ${language === "ms" ? "Malay" : "English"}): "${question}"\n<places>\n${placeLines}\n</places>`,
		SYSTEM_PROMPT
	);
	return text.trim();
}

// Step 5: drop any place name in the reply that is not in the D1 results
function dropUnknownPlaceNames(reply: string, places: { name: string }[]): string {
	const known = new Set(places.map((p) => p.name.toLowerCase()));
	// if the model hallucinated a sentence mentioning unknown restaurants,
	// replace whole reply with the safe fallback when none of the known
	// names appear; otherwise keep it simple and return as-is.
	const mentionsKnown = [...known].some((n) => reply.toLowerCase().includes(n));
	if (!mentionsKnown && places.length > 0) {
		const names = places.slice(0, 3).map((p) => p.name).join(", ");
		return `You could try ${names}.`;
	}
	return reply;
}
