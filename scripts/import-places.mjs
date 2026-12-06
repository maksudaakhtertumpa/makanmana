#!/usr/bin/env node
// Import a places CSV into D1. Rows are matched and updated by name —
// no duplicates. Rows with an empty halal_status are skipped.
//
//   npm run import-places                       (data/places.csv, local)
//   npm run import-places -- --remote           (data/places.csv, live)
//   node scripts/import-places.mjs --file data/jakim-update.csv --remote
//
// Rows with empty lat/lng are geocoded from GEOCODE_CACHE below (verified
// against OpenStreetMap Nominatim/Overpass). Unresolvable rows are skipped
// and listed. If a geocoded row lands within 150 m of an existing place of
// the same brand, the existing place is updated instead of duplicating.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

// Convert a raw opening_hours value to the app's JSON format:
//   "Mo-Su 09:30-21:30" -> {"days":"Mo-Su","open":"09:30","close":"21:30"}
//   "24/7"              -> {"allDay":true}
//   "10:00-22:00"       -> {"open":"10:00","close":"22:00"}
// Unparseable or empty values become "" so the UI shows "Hours not checked".
function toHoursJson(raw) {
	const s = String(raw ?? "").trim();
	if (!s) return "";
	if (/^24\s*\/\s*7$/i.test(s)) return JSON.stringify({ allDay: true });

	const withDays = s.match(
		/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Su|Sa))?)\s+(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/i
	);
	if (withDays) {
		return JSON.stringify({
			days: withDays[1],
			open: `${withDays[2].padStart(2, "0")}:${withDays[3]}`,
			close: `${withDays[4].padStart(2, "0")}:${withDays[5]}`,
		});
	}

	const plain = s.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
	if (plain) {
		return JSON.stringify({
			open: `${plain[1].padStart(2, "0")}:${plain[2]}`,
			close: `${plain[3].padStart(2, "0")}:${plain[4]}`,
		});
	}

	return "";
}

const remote = process.argv.includes("--remote");
const fileArgIdx = process.argv.indexOf("--file");
const defaultPath = new URL("../data/places.csv", import.meta.url).pathname;
const fileArg = fileArgIdx >= 0 ? process.argv[fileArgIdx + 1] : defaultPath;
// resolve relative to cwd first, then to the script directory
const csvPath = existsSync(fileArg) ? fileArg : new URL(`../${fileArg}`, import.meta.url).pathname;
const dbArgs = remote
	? ["d1", "execute", "makanmana-db", "--remote"]
	: ["d1", "execute", "makanmana-db", "--local", "--persist-to", ".wrangler/state"];

function run(args) {
	return execFileSync("npx", ["wrangler", ...args], {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
}

// Minimal CSV parser: double quotes, commas and newlines inside quotes.
function parseCsv(text) {
	const rows = [];
	let row = [];
	let field = "";
	let inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (inQuotes) {
			if (ch === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += ch;
			}
		} else if (ch === '"') {
			inQuotes = true;
		} else if (ch === ",") {
			row.push(field);
			field = "";
		} else if (ch === "\n") {
			row.push(field);
			if (row.some((c) => c !== "")) rows.push(row);
			row = [];
			field = "";
		} else if (ch !== "\r") {
			field += ch;
		}
	}
	row.push(field);
	if (row.some((c) => c !== "")) rows.push(row);
	return rows;
}

const csv = readFileSync(csvPath, "utf8");
const rows = parseCsv(csv);
const header = rows.shift().map((h) => h.trim());
const REQUIRED = ["name", "halal_status", "lat", "lng"];
for (const col of REQUIRED) {
	if (!header.includes(col)) {
		console.error(`CSV must have a "${col}" column. Found: ${header.join(", ")}`);
		process.exit(1);
	}
}

const validHalal = ["jakim", "muslim_owned", "pork_free", "unverified", "not_halal"];

// Verified coordinates for rows the CSVs leave empty (Nominatim + Overpass).
const AEON_TAMAN_EQUINE = { lat: 2.9947868, lng: 101.6744490 }; // the mall node
const GEOCODE_CACHE = {
	"tealive dt – petronas seri kembangan": { lat: 3.019707, lng: 101.7135 },
	"tealive – petronas taman equine": { lat: 2.994801, lng: 101.676748 },
	"us pizza – seri kembangan": { lat: 3.013137, lng: 101.695656 },
	"pizza hut delivery – seri kembangan": { lat: 3.01219, lng: 101.717473 },
	"kfc – seri kembangan (taman perdana)": { lat: 3.030546, lng: 101.70899 },
	"zus coffee – olive hill": { lat: 3.013599, lng: 101.696134 },
	"zus coffee – taman equine": { lat: 2.996781, lng: 101.678928 },
	"aeon delica – taman equine": { lat: 2.9947868, lng: 101.6744490 },
	"berry's cake house – taman equine": { lat: 2.9947868, lng: 101.6744490 },
	"domino's pizza – taman equine": { lat: 2.996263, lng: 101.669511 },
	"famicafe – familymart equine park": { lat: 2.994801, lng: 101.676748 },
	"domino's pizza – putra permai": { lat: 2.996263, lng: 101.669511 },
	// jakim-update-4 rows (Nominatim + Overpass verified)
	"ai-cha – taman sri serdang": { lat: 3.0094661, lng: 101.7133675 },
	"coolblog – big serdang": { lat: 3.0083329, lng: 101.7127027 },
	"jom cha by farm fresh – upm serdang": { lat: 2.9918365, lng: 101.720677 },
	"mcdonald's – sri serdang prima": { lat: 3.0086089, lng: 101.7146788 },
	"mcdonald's – shell serdang raya dt": { lat: 3.0391736, lng: 101.7040652 },
	"baker's cottage – sri serdang": { lat: 3.0086089, lng: 101.7146788 },
	"tealive – upm serdang": { lat: 3.0094726, lng: 101.7135957 },
	"marrybrown – sri serdang": { lat: 3.0074135, lng: 101.7129148 },
	"subway – caltex serdang": { lat: 3.0473766, lng: 101.7040188 },
	"pizza hut delivery – sri serdang": { lat: 3.0121899, lng: 101.7174729 },
	"famicafe – familymart taman sri serdang": { lat: 3.0087924, lng: 101.7147123 },
	"kfc – sri serdang": { lat: 3.00812, lng: 101.7135715 },
	"domino's pizza – serdang perdana": { lat: 3.0316379, lng: 101.7085339 },
	"secret recipe – serdang perdana": { lat: 3.0085298, lng: 101.7144915 },
	"restoran thai ori – sri serdang": { lat: 3.0092946, lng: 101.7141614 },
	// indian-update.csv (address geocoded: Jalan LP 7/4, Taman Lestari Perdana)
	"nasi kandar basikal": { lat: 3.0070107, lng: 101.6674857 },
};

// rows inside the AEON mall share its geocoded point
const AEON_ROWS = new Set([
	"9 kopitiam – aeon taman equine",
	"coco cafe – aeon taman equine",
	"la boheme – aeon taman equine",
	"d'laksa – aeon taman equine",
	"empire sushi – aeon taman equine",
	"jom cha by farm fresh – aeon taman equine",
	"chatramue – aeon taman equine",
	"baker's cottage – aeon taman equine",
	"tealive – aeon taman equine",
	"hwc coffee – aeon taman equine",
	"llaollao – aeon taman equine",
	"richeese factory – aeon taman equine",
	"secret recipe – aeon taman equine",
	"sushi king – aeon taman equine",
	"the chicken rice shop – aeon taman equine",
	"zus coffee – aeon taman equine",
]);

function brandOf(name) {
	return name
		.split("\u2013")[0]
		.split("-")[0]
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9'& ]/g, "")
		.trim();
}

function metres(a, b) {
	const R = 6371000;
	const rad = (d) => (d * Math.PI) / 180;
	const dLat = rad(b.lat - a.lat);
	const dLng = rad(b.lng - a.lng);
	const x =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(x));
}
let imported = 0;
let updated = 0;
let skipped = 0;
let failed = 0;
const skippedRows = [];

const esc = (s) => String(s ?? "").replace(/'/g, "''");

for (const row of rows) {
	const place = Object.fromEntries(header.map((h, i) => [h, (row[i] ?? "").trim()]));

	if (!place.name) {
		skipped++;
		continue;
	}
	if (!place.halal_status) {
		console.log(`SKIP (no halal_status): ${place.name}`);
		skipped++;
		continue;
	}
	if (!validHalal.includes(place.halal_status)) {
		console.log(`SKIP (bad halal_status "${place.halal_status}"): ${place.name}`);
		skipped++;
		continue;
	}
	// does the place exist by name?
	const existingByName = JSON.parse(
		run(
			dbArgs.concat([
				"--json",
				"--command",
				`SELECT id FROM places WHERE LOWER(name) = LOWER('${esc(place.name)}')`,
			])
		)
	)[0].results[0];

	let lat = parseFloat(place.lat);
	let lng = parseFloat(place.lng);

	// geocode empty coordinates
	if (Number.isNaN(lat) || Number.isNaN(lng)) {
		const key = place.name.toLowerCase().trim();
		let geo = GEOCODE_CACHE[key] ?? null;
		if (!geo && AEON_ROWS.has(key)) geo = AEON_TAMAN_EQUINE;
		if (!geo && /aeon taman equine/i.test(key)) geo = AEON_TAMAN_EQUINE;
		if (geo) {
			lat = geo.lat;
			lng = geo.lng;
			console.log(`GEOCODED: ${place.name} -> ${lat}, ${lng}`);
		} else {
			console.log(`SKIP (no coordinates found on OSM): ${place.name}`);
			skippedRows.push(place.name);
			skipped++;
			continue;
		}
	}

	// 150 m dedupe: two rows are the same place only if the name matches after
	// removing the brand (e.g. both "The Mines"). Different outlet names
	// (Putra Permai vs Taman Equine) stay separate even when close together.
	let dedupeUpdated = null;
	if (!existingByName) {
		const nearby = JSON.parse(
			run(
				dbArgs.concat([
					"--json",
					"--command",
					`SELECT id, name, lat, lng FROM places WHERE status = 'live'`,
				])
			)
		)[0].results;
		const outletOf = (n) =>
			n
				.toLowerCase()
				.split("\u2013")
				.pop()
				.replace(/[^a-z0-9'& ]/g, " ")
				.trim();
		const brand = brandOf(place.name);
		const outlet = outletOf(place.name);
		for (const row of nearby) {
			if (brandOf(row.name) !== brand) continue;
			if (outletOf(row.name) !== outlet) continue;
			const m = metres({ lat, lng }, { lat: row.lat, lng: row.lng });
			if (m <= 150) {
				dedupeUpdated = row;
				console.log(`DEDUPE: "${place.name}" is within ${Math.round(m)} m of existing "${row.name}" (same brand AND outlet) -> updating it`);
				break;
			}
		}
	}

	const hoursJson = toHoursJson(place.opening_hours);
	if (place.opening_hours && !hoursJson) {
		console.log(`HOURS unparsed, stored empty ("Hours not checked"): ${place.name} [${place.opening_hours}]`);
	}

	// price_level: keep empty as 0 (unknown) — never default to a made-up price
	const priceParsed = parseInt(place.price_level, 10);
	const priceValue = [1, 2, 3].includes(priceParsed) ? priceParsed : 0;



	const existing = existingByName
		? { id: existingByName.id }
		: dedupeUpdated
			? { id: dedupeUpdated.id }
			: null;
	const effectiveName = dedupeUpdated && !existingByName ? dedupeUpdated.name : place.name;

	const sql = existing
		? `UPDATE places SET
				lat = ${lat}, lng = ${lng},
				address = '${esc(place.address)}',
				cuisine = '${esc(place.cuisine)}',
				price_level = ${priceValue},
				opening_hours = '${esc(hoursJson)}',
				halal_status = '${place.halal_status}',
				status_note = '${esc(place.status_note)}',
				status_source = '${esc(place.status_source)}',
				checked_at = '${esc(place.checked_at)}',
				cert_expiry = '${esc(place.cert_expiry)}',
				dishes = '${esc(place.dishes)}'
			 WHERE id = ${existing.id}`
		: `INSERT INTO places (name, lat, lng, address, cuisine, price_level,
				opening_hours, halal_status, status_note, status_source, checked_at,
				cert_expiry, dishes, status)
			 VALUES ('${esc(effectiveName)}', ${lat}, ${lng}, '${esc(place.address)}',
				'${esc(place.cuisine)}', ${priceValue},
				'${esc(hoursJson)}', '${place.halal_status}',
				'${esc(place.status_note)}', '${esc(place.status_source)}',
				'${esc(place.checked_at)}', '${esc(place.cert_expiry)}',
				'${esc(place.dishes)}', 'live')`;

	try {
		run(dbArgs.concat(["--command", sql]));
		if (existing) {
			updated++;
			console.log(`UPDATED: ${place.name}`);
		} else {
			imported++;
			console.log(`IMPORTED: ${place.name}`);
		}
	} catch (e) {
		failed++;
		console.error(`FAILED: ${place.name} — ${e.message.split("\n")[0]}`);
	}
}

console.log(
	`\nDone (${remote ? "LIVE" : "local"} database): ${imported} imported, ${updated} updated, ${skipped} skipped, ${failed} failed.`
);
if (skippedRows.length > 0) {
	console.log(`\nSkipped rows (no coordinates found on OSM):\n  - ${skippedRows.join("\n  - ")}`);
}
