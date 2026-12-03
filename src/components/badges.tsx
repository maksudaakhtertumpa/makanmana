import { badge } from "@/lib/halal";
import { isOpenNow, formatHours, HOURS_UNKNOWN } from "@/lib/hours";
import { Star, ShieldCheck, Moon, Utensils, AlertCircle, CircleHelp } from "lucide-react";

// Clear coloured pills with an icon. The halal label is the most important
// element on every card, so pills are fully rounded, 10-11px semibold.
const ICONS = {
	jakim: ShieldCheck,
	muslim_owned: Moon,
	pork_free: Utensils,
	unverified: CircleHelp,
	not_halal: AlertCircle,
} as const;

export function HalalBadge({ status, className = "" }: { status: string; className?: string }) {
	const b = badge(status);
	const Icon = ICONS[status as keyof typeof ICONS] ?? CircleHelp;
	return (
		<span
			className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${b.className} ${className}`}
		>
			<Icon size={11} strokeWidth={2.4} aria-hidden="true" />
			{b.label}
		</span>
	);
}

export function OpenNow({ hours, className = "" }: { hours: string; className?: string }) {
	const open = isOpenNow(hours);
	const label = open
		? "Open now"
		: hours
			? `Closed · ${formatHours(hours)}`
			: HOURS_UNKNOWN;
	return (
		<span className={`text-[11px] font-medium ${open ? "text-jakim-fg" : "text-muted-2"} ${className}`}>
			{label}
		</span>
	);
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
