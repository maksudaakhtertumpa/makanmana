#!/usr/bin/env node
// Remove demo rows (is_demo = 1) from the D1 places table.
// Runs against the local dev database by default, or the live one with --remote.

import { execFileSync } from "node:child_process";

const remote = process.argv.includes("--remote");
const dbArg = remote
	? ["d1", "execute", "makanmana-db", "--remote"]
	: ["d1", "execute", "makanmana-db", "--local", "--persist-to", ".wrangler/state"];

function run(args) {
	return execFileSync("npx", ["wrangler", ...args], {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
}

const countOut = run(dbArg.concat(["--json", "--command", "SELECT COUNT(*) AS n FROM places WHERE is_demo = 1"]));
const count = JSON.parse(countOut)[0].results[0].n;
if (count === 0) {
	console.log("No demo places to delete.");
	process.exit(0);
}

console.log(`Deleting ${count} demo place(s)${remote ? " from the LIVE database" : " from the local database"}…`);
run(dbArg.concat([
		"--command",
		`DELETE FROM reviews WHERE place_id IN (SELECT id FROM places WHERE is_demo = 1);
		 DELETE FROM reports WHERE place_id IN (SELECT id FROM places WHERE is_demo = 1);
		 DELETE FROM favourites WHERE place_id IN (SELECT id FROM places WHERE is_demo = 1);
		 DELETE FROM places WHERE is_demo = 1;`,
	])
);
console.log("Done. Demo places, their reviews, reports and favourites are removed.");
