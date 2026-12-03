#!/usr/bin/env node
// Import data/places.csv into D1. Rows are matched and updated by name —
// no duplicates. Rows with an empty halal_status are skipped.
//
//   npm run import-places            (local dev database)
//   npm run import-places -- --remote (live database)

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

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

const csv = readFileSync(new URL("../data/places.csv", import.meta.url), "utf8");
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
let imported = 0;
let updated = 0;
let skipped = 0;
let failed = 0;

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
	const lat = parseFloat(place.lat);
	const lng = parseFloat(place.lng);
	if (Number.isNaN(lat) || Number.isNaN(lng)) {
		console.log(`SKIP (bad lat/lng): ${place.name}`);
		skipped++;
		continue;
	}

	const hoursJson = toHoursJson(place.opening_hours);
	if (place.opening_hours && !hoursJson) {
		console.log(`HOURS unparsed, stored empty ("Hours not checked"): ${place.name} [${place.opening_hours}]`);
	}

	// price_level: keep empty as 0 (unknown) — never default to a made-up price
	const priceParsed = parseInt(place.price_level, 10);
	const priceValue = [1, 2, 3].includes(priceParsed) ? priceParsed : 0;

	// does the place exist by name?
	const existing = JSON.parse(
		run(
			dbArgs.concat([
				"--json",
				"--command",
				`SELECT id FROM places WHERE LOWER(name) = LOWER('${esc(place.name)}')`,
			])
		)
	)[0].results[0];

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
			 VALUES ('${esc(place.name)}', ${lat}, ${lng}, '${esc(place.address)}',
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
