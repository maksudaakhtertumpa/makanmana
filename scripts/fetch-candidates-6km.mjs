#!/usr/bin/env node
// Fetch restaurant candidates from OpenStreetMap via the Overpass API,
// within 3 km of Seri Kembangan (3.03333, 101.71667).
//
// Output: data/places-candidates.csv — NOT imported anywhere. A human checks
// these rows, sets halal_status by hand and moves them into data/places.csv.
//
// halal_status is "unverified" for EVERY row, even when OSM tags
// diet:halal=yes/only (that tag only becomes status_note "OSM tag: halal").
// status_source, checked_at and cert_expiry stay empty.
//
// OpenStreetMap data is ODbL licensed; keep the credit in the README.

import { writeFileSync, readFileSync, mkdirSync } from "node:fs";

const LAT = 3.03333;
const LNG = 101.71667;
const RADIUS_M = 6000;

const query = `
[out:json][timeout:60];
(
  node(around:${RADIUS_M},${LAT},${LNG})["amenity"~"^(restaurant|fast_food|cafe|food_court)$"];
  way(around:${RADIUS_M},${LAT},${LNG})["amenity"~"^(restaurant|fast_food|cafe|food_court)$"];
);
out center tags;
`;

const OVERPASS_URLS = [
	"https://overpass-api.de/api/interpreter",
	"https://overpass.kumi.systems/api/interpreter",
];

async function fetchOverpass() {
	let lastError;
	for (const url of OVERPASS_URLS) {
		try {
			console.log(`Querying ${url}…`);
			const res = await fetch(url, {
				method: "POST",
				headers: {
					"User-Agent": "MakanMana/1.0 (hackathon data import; ODbL credit kept)",
				},
				body: "data=" + encodeURIComponent(query),
				signal: AbortSignal.timeout(90000),
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const data = await res.json();
			console.log(`Got ${data.elements.length} elements.`);
			return data.elements;
		} catch (e) {
			lastError = e;
			console.log(`Failed: ${e.message}. Trying next mirror…`);
		}
	}
	throw lastError;
}

function addressFromTags(tags) {
	const parts = [];
	if (tags["addr:housenumber"]) parts.push(tags["addr:housenumber"]);
	if (tags["addr:street"]) parts.push(tags["addr:street"]);
	if (tags["addr:suburb"] || tags["addr:neighbourhood"])
		parts.push(tags["addr:suburb"] ?? tags["addr:neighbourhood"]);
	if (tags["addr:city"]) parts.push(tags["addr:city"]);
	return parts.join(" ");
}

function cuisineFromTags(tags) {
	const raw = tags.cuisine ?? "";
	const map = {
		nasi: "malay", malay: "malay", "malaysian": "malay", mamak: "indian",
		indian: "indian", "banana_leaf": "indian", roti: "indian",
		chinese: "chinese", noodle: "chinese", dumpling: "chinese", dim_sum: "chinese",
		burger: "western", "pizza": "western", sandwich: "western", steak: "western",
		western: "western", american: "fast food", fried_food: "fast food",
		fried_chicken: "fast food", chicken: "fast food", coffee_shop: "cafe",
		coffee: "cafe", bakery: "cafe", dessert: "cafe", ice_cream: "cafe",
	};
	const first = raw.split(";")[0]?.trim().toLowerCase() ?? "";
	if (!first) return "";
	return map[first] ?? first;
}

function hoursFromTags(tags) {
	const oh = tags.opening_hours ?? "";
	if (!oh) return "";
	// keep only simple "HH:MM-HH:MM" ranges; complex rules stay raw but capped
	if (oh.length > 60) return oh.slice(0, 60);
	return oh;
}

function csvEscape(s) {
	const str = String(s ?? "");
	if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
	return str;
}

const elements = await fetchOverpass();

const rows = [];
for (const el of elements) {
	const tags = el.tags ?? {};
	const name = tags.name;
	if (!name) continue;
	const lat = el.lat ?? el.center?.lat;
	const lng = el.lon ?? el.center?.lon;
	if (lat == null || lng == null) continue;

	const halalTag = tags["diet:halal"];
	const statusNote =
		halalTag === "yes" || halalTag === "only" ? "OSM tag: halal" : "";

	rows.push({
		name,
		lat: lat.toFixed(6),
		lng: lng.toFixed(6),
		address: addressFromTags(tags),
		cuisine: cuisineFromTags(tags),
		price_level: "",
		opening_hours: hoursFromTags(tags),
		halal_status: "unverified",
		status_note: statusNote,
		status_source: "",
		checked_at: "",
		cert_expiry: "",
		dishes: "",
	});
}

// de-duplicate by name (ways and nodes can overlap)
const seen = new Set();
let unique = rows.filter((r) => {
	const key = r.name.toLowerCase();
	if (seen.has(key)) return false;
	seen.add(key);
	return true;
});

const header = [
	"name", "lat", "lng", "address", "cuisine", "price_level", "opening_hours",
	"halal_status", "status_note", "status_source", "checked_at", "cert_expiry", "dishes",
];
// keep only places NOT already in data/places.csv
const existingCsv = readFileSync(new URL("../data/places.csv", import.meta.url), "utf8");
const existing = new Set(
	existingCsv
		.split("\n")
		.slice(1)
		.map((line) => line.split(",")[0].replace(/^"|"$/g, "").trim().toLowerCase())
		.filter(Boolean)
);
unique = unique.filter((r) => !existing.has(r.name.toLowerCase()));

const csv =
	header.join(",") +
	"\n" +
	unique.map((r) => header.map((h) => csvEscape(r[h])).join(",")).join("\n") +
	"\n";

mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/places-candidates-6km.csv", import.meta.url), csv);

const tagged = unique.filter((r) => r.status_note).length;
console.log(
	`Saved ${unique.length} candidates to data/places-candidates-6km.csv (${tagged} with an OSM halal tag). ` +
		`Every row has halal_status=unverified. Do NOT import this file directly.`
);
