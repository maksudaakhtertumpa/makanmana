// Opening hours: stored as JSON in the places table:
//   {"days": "Mo-Su", "open": "09:30", "close": "21:30"}
//   {"allDay": true}                                       (24/7)
//   {"days": "Tu-Su", "open": "07:30", "close": "10:00"}
// Legacy plain text ("Open 24 hours", "9 AM to 10 PM") still parses so old
// rows keep working. When hours are empty or unparseable, the UI shows
// "Hours not checked" — we never guess.

export type Hours = {
	days?: string; // "Mo-Su" style range; missing means every day
	open?: string; // "HH:MM"
	close?: string; // "HH:MM", may be past midnight
	allDay?: boolean;
};

const DAY_CODES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]; // index = JS getDay()

export function parseHours(raw: string): Hours | null {
	if (!raw) return null;
	const s = raw.trim();
	if (!s) return null;

	// JSON format
	if (s.startsWith("{")) {
		try {
			const obj = JSON.parse(s) as Hours;
			if (obj && (obj.allDay || (obj.open && obj.close))) return obj;
			return null;
		} catch {
			return null;
		}
	}

	// "24/7"
	if (/^24\s*\/\s*7$/i.test(s) || /open\s*24\s*hours/i.test(s)) {
		return { allDay: true };
	}

	// optional day range then times: "Mo-Su 09:30-21:30", "10:00-22:00",
	// "9 AM to 10 PM"
	const m = s.match(
		/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s+)?(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/i
	);
	if (m) {
		return {
			days: m[1]?.trim() || undefined,
			open: `${m[2].padStart(2, "0")}:${m[3]}`,
			close: `${m[4].padStart(2, "0")}:${m[5]}`,
		};
	}

	const ampm = s.match(
		/^(?:(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?)\s*(?:to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i
	);
	if (ampm) {
		const to24 = (h: string, ap?: string) => {
			let hour = parseInt(h) % 12;
			if (ap?.toLowerCase().startsWith("p")) hour += 12;
			return `${String(hour).padStart(2, "0")}:${ampm[2] ?? "00"}`;
		};
		return {
			open: to24(ampm[1], ampm[3]),
			close: to24(ampm[4], ampm[6]),
		};
	}

	return null;
}

function toMinutes(hhmm: string): number {
	const [hStr, mStr] = hhmm.split(":");
	return (parseInt(hStr, 10) % 24) * 60 + parseInt(mStr, 10);
}

function dayInRange(days: string | undefined, now: Date): boolean {
	if (!days) return true;
	const codes = days.split("-");
	const start = DAY_CODES.indexOf(codes[0]);
	const end = DAY_CODES.indexOf(codes[codes.length - 1]);
	const today = now.getDay();
	if (start === -1 || end === -1) return true;
	if (start <= end) return today >= start && today <= end;
	// wrap past Sunday, e.g. "Tu-Su" or "Fr-Mo"
	return today >= start || today <= end;
}

export function isOpenNow(raw: string, now = new Date()): boolean {
	const h = parseHours(raw);
	if (!h) return false;
	if (h.allDay) return true;
	if (!h.open || !h.close) return false;
	if (!dayInRange(h.days, now)) return false;
	const start = toMinutes(h.open);
	let end = toMinutes(h.close);
	if (end <= start) end += 24 * 60; // closes past midnight
	const cur = now.getHours() * 60 + now.getMinutes();
	const curW = cur < start ? cur + 24 * 60 : cur;
	return curW >= start && curW <= end;
}

// Human display: "Open 24 hours", "Mo–Su, 9:30 AM – 9:30 PM",
// "7:30 AM – 10:00 AM". Empty string when hours are unknown.
export function formatHours(raw: string): string {
	const h = parseHours(raw);
	if (!h) return "";
	if (h.allDay) return "Open 24 hours";
	const days = h.days ? `${h.days.replace("-", "–")}, ` : "";
	return `${days}${formatTime(h.open!)} – ${formatTime(h.close!)}`;
}

function formatTime(hhmm: string): string {
	const [hStr, mStr] = hhmm.split(":");
	const h = parseInt(hStr, 10);
	const m = parseInt(mStr, 10);
	const ampm = h >= 12 ? "PM" : "AM";
	const hour = h % 12 === 0 ? 12 : h % 12;
	return m === 0 ? `${hour} ${ampm}` : `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export const HOURS_UNKNOWN = "Hours not checked";
