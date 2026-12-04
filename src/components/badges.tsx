"use client";

import { useEffect, useState } from "react";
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

// P4: render nothing until mounted, then evaluate open-now on the client
// clock only — the server and client can disagree (timezone/time drift),
// which caused hydration mismatches.
export function OpenNow({ hours, className = "" }: { hours: string; className?: string }) {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	if (!mounted) return null;
	if (!isOpenNow(hours)) return null;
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
