// opening_hours holds a human-readable string like "9 AM to 10 PM" or
// "Open 24 hours". Parse the first range to guess open/closed; this is a
// display heuristic, not a guarantee.

type Minutes = number;

function toMinutes(h: number, ampm: string): Minutes {
	let hour = h % 12;
	if (ampm.toLowerCase().startsWith("p")) hour += 12;
	return hour * 60;
}

export function isOpenNow(hours: string, now = new Date()): boolean {
	if (!hours) return false;
	if (/24\s*hours/i.test(hours)) return true;
	const m = hours.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*(?:to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
	if (!m) return false;
	const start = toMinutes(parseInt(m[1]), m[3] ?? "am");
	let end = toMinutes(parseInt(m[4]), m[6] ?? "pm");
	// times like "9 AM to 2 AM" wrap past midnight
	if (end <= start) end += 24 * 60;
	const cur = now.getHours() * 60 + now.getMinutes();
	const curWrapped = cur < start ? cur + 24 * 60 : cur;
	return curWrapped >= start && curWrapped <= end;
}
