"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, X, EyeOff, Eye, AlertTriangle } from "lucide-react";
import { HalalBadge } from "@/components/badges";
import { BackButton } from "@/components/back-button";
import type { AdminPlace, AdminReport, AdminReview, AdminDish, AdminStats } from "./page";

const REASON_LABELS: Record<string, string> = {
	halal_status: "Halal status is wrong",
	closed: "Place is closed for good",
	location_hours: "Wrong location or hours",
	price_menu: "Wrong price or menu",
	other: "Something else",
};

export function AdminClient({
	pendingPlaces,
	pendingReports,
	reviews,
	pendingDishes,
	stats,
}: {
	pendingPlaces: AdminPlace[];
	pendingReports: AdminReport[];
	reviews: AdminReview[];
	pendingDishes: AdminDish[];
	stats: AdminStats;
}) {
	const [tab, setTab] = useState<"places" | "reports" | "reviews" | "dishes">("places");

	async function call(path: string, body: Record<string, unknown>) {
		await fetch(path, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
		window.location.reload();
	}

	return (
		<main className="flex-1 py-5 px-5 md:px-[4%] max-w-[1280px] mx-auto w-full flex flex-col gap-5">
			<header>
				<BackButton />
			</header>
			<h1 className="text-[24px] font-bold text-ink">Admin queue</h1>

			<div className="grid grid-cols-4 gap-3">
				<Count n={pendingPlaces.length} label="New places" />
				<Count n={pendingReports.length} label="Reports" />
				<Count n={pendingDishes.length} label="Dishes" />
				<Count n={reviews.filter((r) => r.hidden).length} label="Hidden reviews" />
			</div>

			<section className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-3">
				<h2 className="text-[13px] font-semibold text-muted">Activity</h2>
				<div className="grid grid-cols-3 md:grid-cols-5 gap-2">
					<Stat n={stats.searches} label="Searches" />
					<Stat n={stats.asks} label="AI questions" />
					<Stat n={stats.place_views} label="Place views" />
					<Stat n={stats.saves} label="Saves" />
					<Stat n={stats.unique_users} label="Unique users" />
				</div>
			</section>

			<div className="flex gap-2">
				{(
					[
						["places", "New places"],
						["reports", "Reports"],
						["reviews", "Reviews"],
						["dishes", "Dishes"],
					] as const
				).map(([key, label]) => (
					<button
						key={key}
						type="button"
						onClick={() => setTab(key)}
						aria-pressed={tab === key}
						className={`h-11 px-4 rounded-chip text-[13px] font-medium ${
							tab === key ? "bg-accent text-ink" : "bg-surface border border-border text-ink"
						}`}
					>
						{label}
					</button>
				))}
			</div>

			{tab === "places" && (
				<section className="flex flex-col gap-3">
					{pendingPlaces.length === 0 && <Empty text="No new places waiting." />}
					{pendingPlaces.map((p) => (
						<div key={p.id} className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-3 fade-up">
							<div className="flex items-start justify-between gap-2">
								<div className="min-w-0">
									<h2 className="text-[15px] font-semibold text-ink truncate">{p.name}</h2>
									<p className="text-[12px] text-muted truncate">
										{p.address || "No address"} · {p.cuisine}
									</p>
									<HalalBadge status={p.halal_status} className="mt-1" />
									{p.status_note && (
										<p className="text-[12px] text-ink mt-1.5 break-words">
											<span className="font-semibold">Evidence:</span> {p.status_note}
										</p>
									)}
									{p.status_source && (
										<p className="text-[11px] text-muted">
											Source: {p.status_source}
										</p>
									)}
								</div>
								{p.cert_photo_url ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										src={p.cert_photo_url}
										alt="Certificate proof"
										className="w-16 h-16 rounded-[12px] object-cover border border-border"
									/>
								) : (
									<span className="w-16 h-16 rounded-[12px] border border-border bg-bg flex items-center justify-center text-[10px] text-muted-2">
										No proof
									</span>
								)}
							</div>
							<div className="flex gap-2">
								<button
									type="button"
									onClick={() => call("/api/admin/places", { id: p.id, action: "approve" })}
									className="flex-1 h-12 rounded-btn bg-accent text-ink text-sm font-semibold shadow-glow flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
								>
									<Check size={16} /> Approve
								</button>
								<button
									type="button"
									onClick={() => call("/api/admin/places", { id: p.id, action: "reject" })}
									className="flex-1 h-12 rounded-btn bg-surface border border-border text-danger text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
								>
									<X size={16} /> Reject
								</button>
							</div>
						</div>
					))}
				</section>
			)}

			{tab === "reports" && (
				<section className="flex flex-col gap-3">
					{pendingReports.length === 0 && <Empty text="No pending reports." />}
					{pendingReports.map((r) => (
						<div key={r.id} className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-3 fade-up">
							<div className="flex items-start gap-2">
								<AlertTriangle size={18} className="text-danger mt-0.5 shrink-0" />
								<div className="min-w-0">
									<h2 className="text-[15px] font-semibold text-ink truncate">{r.place_name}</h2>
									<p className="text-[12px] text-muted truncate">
										{REASON_LABELS[r.reason] ?? r.reason} · reported by {r.reporter}
									</p>
									{r.note && <p className="text-[13px] text-ink mt-1 break-words">{r.note}</p>}
								</div>
							</div>
							<div className="flex gap-2">
								<Link
									href={`/places/${r.place_id}`}
									className="flex-1 h-12 rounded-btn bg-surface border border-border text-ink text-sm font-semibold flex items-center justify-center active:scale-[0.97] transition-transform"
								>
									View place
								</Link>
								<button
									type="button"
									onClick={() => call("/api/admin/reports", { id: r.id, action: "resolve" })}
									className="flex-1 h-12 rounded-btn bg-accent text-ink text-sm font-semibold shadow-glow flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
								>
									<Check size={16} /> Resolve
								</button>
								<button
									type="button"
									onClick={() => call("/api/admin/reports", { id: r.id, action: "dismiss" })}
									className="flex-1 h-12 rounded-btn bg-surface border border-border text-danger text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
								>
									<X size={16} /> Dismiss
								</button>
							</div>
						</div>
					))}
				</section>
			)}

			{tab === "reviews" && (
				<section className="flex flex-col gap-3">
					{reviews.length === 0 && <Empty text="No reviews yet." />}
					{reviews.map((r) => (
						<div key={r.id} className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-2 fade-up">
							<div className="flex items-center justify-between gap-2">
								<div className="min-w-0">
									<h2 className="text-[14px] font-semibold text-ink truncate">
										{r.place_name} · {"★".repeat(r.rating)}
									</h2>
									<p className="text-[12px] text-muted truncate">
										by {r.author} {r.hidden ? "· hidden" : ""}
									</p>
									{r.text && <p className="text-[13px] text-ink mt-1">{r.text}</p>}
								</div>
								<button
									type="button"
									onClick={() =>
										call("/api/admin/reviews", { id: r.id, action: r.hidden ? "unhide" : "hide" })
									}
									aria-label={r.hidden ? "Show review" : "Hide review"}
									className="w-11 h-11 rounded-full bg-bg border border-border flex items-center justify-center text-ink shrink-0 active:scale-[0.97] transition-transform"
								>
									{r.hidden ? <Eye size={18} /> : <EyeOff size={18} />}
								</button>
							</div>
						</div>
					))}
				</section>
			)}

			{tab === "dishes" && (
				<section className="flex flex-col gap-3">
					{pendingDishes.length === 0 && <Empty text="No dishes waiting." />}
					{pendingDishes.map((d) => (
						<div key={d.id} className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-2 fade-up">
							<div className="flex items-start justify-between gap-2">
								<div className="min-w-0">
									<h2 className="text-[15px] font-semibold text-ink truncate">
										{d.name}
										{d.is_popular ? " · popular" : ""}
									</h2>
									<p className="text-[12px] text-muted truncate">
										{d.place_name}
										{d.price != null ? ` · RM ${d.price.toFixed(2)}` : " · no price"}
									</p>
								</div>
								<div className="flex gap-2 shrink-0">
									<button
										type="button"
										onClick={() => call("/api/admin/menu", { id: d.id, action: "approve" })}
										aria-label={`Approve ${d.name}`}
										className="w-11 h-11 rounded-full bg-jakim-bg text-jakim-fg flex items-center justify-center active:scale-[0.97] transition-transform"
									>
										<Check size={18} />
									</button>
									<button
										type="button"
										onClick={() => call("/api/admin/menu", { id: d.id, action: "reject" })}
										aria-label={`Reject ${d.name}`}
										className="w-11 h-11 rounded-full bg-nothalal-bg text-nothalal-fg flex items-center justify-center active:scale-[0.97] transition-transform"
									>
										<X size={18} />
									</button>
								</div>
							</div>
						</div>
					))}
				</section>
			)}
		</main>
	);
}

function Count({ n, label }: { n: number; label: string }) {
	return (
		<div className="bg-surface rounded-card shadow-soft p-4 flex flex-col items-center">
			<span className="text-[22px] font-bold text-ink">{n}</span>
			<span className="text-[11px] text-muted">{label}</span>
		</div>
	);
}

function Stat({ n, label }: { n: number; label: string }) {
	return (
		<div className="bg-bg rounded-chip p-2.5 flex flex-col items-center text-center">
			<span className="text-[16px] font-bold text-ink">{n}</span>
			<span className="text-[10px] text-muted-2 leading-tight">{label}</span>
		</div>
	);
}

function Empty({ text }: { text: string }) {
	return (
		<div className="bg-surface rounded-card shadow-card p-6 text-center">
			<p className="text-muted text-sm">{text}</p>
		</div>
	);
}
