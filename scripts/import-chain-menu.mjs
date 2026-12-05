#!/usr/bin/env node
// Import data/chain-menu.csv (brand, dish, price_rm, note) into menu_items
// with status 'live', for EVERY live place whose name starts with the brand
// (e.g. "McDonald's – The Mines" matches brand "McDonald's").
// Skips a row when the same dish already exists (case-insensitive) for the
// place, so re-runs are safe. After import, price_min/price_max are
// recomputed for every touched place.
//
//   node scripts/import-chain-menu.mjs            (remote live DB)
//   node scripts/import-chain-menu.mjs --local    (local D1 state)

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const remote = !process.argv.includes("--local");
const dbArgs = remote
	? ["d1", "execute", "makanmana-db", "--remote", "--json"]
	: ["d1", "execute", "makanmana-db", "--local", "--persist-to", ".wrangler/state", "--json"];

function run(sql) {
	const out = execFileSync("npx", ["wrangler", ...dbArgs, "--command", sql], {
		encoding: "utf8",
	});
	const parsed = JSON.parse(out.slice(out.indexOf("[")));
	return parsed[0]?.results ?? [];
}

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
				} else inQuotes = false;
			} else field += ch;
		} else if (ch === '"') inQuotes = true;
		else if (ch === ",") {
			row.push(field);
			field = "";
		} else if (ch === "\n") {
			row.push(field);
			if (row.some((c) => c !== "")) rows.push(row);
			row = [];
			field = "";
		} else if (ch !== "\r") field += ch;
	}
	row.push(field);
	if (row.some((c) => c !== "")) rows.push(row);
	return rows;
}

const csv = readFileSync(new URL("../data/chain-menu.csv", import.meta.url), "utf8");
const rows = parseCsv(csv);
const header = rows.shift().map((h) => h.trim());
const bi = header.indexOf("brand");
const di = header.indexOf("dish");
const pi = header.indexOf("price_rm");
const ni = header.indexOf("note");
if (bi < 0 || di < 0 || pi < 0) {
	console.error(`CSV must have brand/dish/price_rm columns. Found: ${header.join(", ")}`);
	process.exit(1);
}

// Live places, matched by lowercase name prefix.
const places = run(`SELECT id, name FROM places WHERE status = 'live'`);
const existing = run(`SELECT place_id, LOWER(name) AS dish FROM menu_items`);
const existingKeys = new Set(existing.map((r) => `${r.place_id}|${r.dish}`));

let inserted = 0;
const touched = new Set();
for (const r of rows) {
	const brand = (r[bi] ?? "").trim().toLowerCase();
	const dish = (r[di] ?? "").trim();
	const price = parseFloat(r[pi]);
	const note = (r[ni] ?? "").trim();
	if (!brand || !dish || !Number.isFinite(price) || price <= 0) continue;
	for (const p of places) {
		if (!p.name.toLowerCase().startsWith(brand)) continue;
		const key = `${p.id}|${dish.toLowerCase()}`;
		if (existingKeys.has(key)) continue;
		existingKeys.add(key);
		const esc = (s) => s.replaceAll("'", "''");
		run(
			`INSERT INTO menu_items (place_id, name, price, status, created_by, note)
			 VALUES (${p.id}, '${esc(dish)}', ${price}, 'live', 'import', '${esc(note)}')`
		);
		touched.add(p.id);
		inserted++;
	}
}

// Recompute the price range for every place that gained menu rows
// (same logic as recalcPriceRange in the admin API).
for (const id of touched) {
	run(
		`UPDATE places SET
			price_min = (SELECT MIN(price) FROM menu_items WHERE place_id = ${id} AND status = 'live' AND price IS NOT NULL),
			price_max = (SELECT MAX(price) FROM menu_items WHERE place_id = ${id} AND status = 'live' AND price IS NOT NULL)
		 WHERE id = ${id}`
	);
}

console.log(`Inserted ${inserted} menu items across ${touched.size} places.`);
