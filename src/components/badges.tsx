import { badge } from "@/lib/halal";
import { isOpenNow } from "@/lib/hours";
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

// P3: only show positive "Open now"; unknown hours show nothing (no
// "Hours not checked" text on cards).
export function OpenNow({ hours, className = "" }: { hours: string; className?: string }) {
	const open = isOpenNow(hours);
	if (!open) return null;
	return (
		<span className={`text-[11px] font-medium text-jakim-fg ${className}`}>Open now</span>
	);
}

// Star rating only when the place has at least one review; otherwise nothing.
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
	if (count < 1) return null;
	return (
		<span className={`inline-flex items-center gap-1 ${className}`}>
			<Star size={size} className="fill-accent-dark text-accent-dark" aria-hidden="true" />
			<span className="text-[12px] font-semibold text-ink">{value.toFixed(1)}</span>
			{showCount && <span className="text-[11px] text-muted-2">({count})</span>}
		</span>
	);
}
