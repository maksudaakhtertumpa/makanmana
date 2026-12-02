import { badge } from "@/lib/halal";
import { Star } from "lucide-react";

export function HalalBadge({ status, className = "" }: { status: string; className?: string }) {
	const b = badge(status);
	return (
		<span
			className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${b.className} ${className}`}
		>
			{b.label}
		</span>
	);
}

export function OpenNow({ hours, className = "" }: { hours: string; className?: string }) {
	// isOpenNow is a pure function; import lazily to keep this component
	// usable on the server without extra bundle weight
	const open = isOpen(hours);
	return (
		<span className={`text-[11px] font-medium ${open ? "text-jakim-fg" : "text-muted-2"} ${className}`}>
			{open ? "Open now" : hours ? `Closed · ${hours}` : "Hours unknown"}
		</span>
	);
}

function isOpen(hours: string): boolean {
	// tiny inline copy of the hours heuristic to avoid a server-only import
	// in a client component
	if (!hours) return false;
	if (/24\s*hours/i.test(hours)) return true;
	const m = hours.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*(?:to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
	if (!m) return false;
	const toMin = (h: number, ap?: string) => {
		let hour = h % 12;
		if (ap?.toLowerCase().startsWith("p")) hour += 12;
		return hour * 60;
	};
	const start = toMin(parseInt(m[1]), m[3]);
	let end = toMin(parseInt(m[4]), m[6]);
	if (end <= start) end += 24 * 60;
	const now = new Date();
	const cur = now.getHours() * 60 + now.getMinutes();
	const curW = cur < start ? cur + 24 * 60 : cur;
	return curW >= start && curW <= end;
}

export function Rating({
	value,
	count,
	size = 14,
	showCount = true,
	className = "",
}: {
	value: number;
	count: number;
	size?: number;
	showCount?: boolean;
	className?: string;
}) {
	return (
		<span className={`inline-flex items-center gap-1 ${className}`}>
			<Star size={size} className="fill-accent-dark text-accent-dark" aria-hidden="true" />
			<span className="text-[12px] font-semibold text-ink">
				{value > 0 ? value.toFixed(1) : "New"}
			</span>
			{showCount && count > 0 && <span className="text-[11px] text-muted-2">({count})</span>}
		</span>
	);
}
