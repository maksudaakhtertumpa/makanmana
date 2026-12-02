#!/usr/bin/env node
// Import data/places.csv into D1. Rows are matched and updated by name —
// no duplicates. Rows with an empty halal_status are skipped.
//
//   npm run import-places            (local dev database)
//   npm run import-places -- --remote (live database)

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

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
				price_level = ${parseInt(place.price_level) || 2},
				opening_hours = '${esc(place.opening_hours)}',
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
				'${esc(place.cuisine)}', ${parseInt(place.price_level) || 2},
				'${esc(place.opening_hours)}', '${place.halal_status}',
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
