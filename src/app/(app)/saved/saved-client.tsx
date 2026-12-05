"use client";

import { useState } from "react";
import Link from "next/link";
import { PlaceCardGrid } from "@/components/place-cards";
import { ErrorBoundary } from "@/components/error-boundary";
import { EmptyState } from "@/components/ui";
import type { PlaceCard } from "@/lib/places";

export function SavedClient({ places }: { places: (PlaceCard & { list_name: string })[] }) {
	const [lists, setLists] = useState(() => {
		const found = new Set<string>(places.map((p) => p.list_name || "Saved"));
		found.add("Saved");
		return [...found];
	});
	const [active, setActive] = useState(lists[0] ?? "Saved");
	const [newListOpen, setNewListOpen] = useState(false);
	const [newListName, setNewListName] = useState("");

	const shown = places.filter((p) => (p.list_name || "Saved") === active);

	function addList() {
		const name = newListName.trim();
		if (!name || lists.includes(name)) {
			setNewListOpen(false);
			setNewListName("");
			return;
		}
		setLists([...lists, name]);
		setActive(name);
		setNewListOpen(false);
		setNewListName("");
	}

	return (
		<main className="flex-1 py-5 px-5 md:px-[4%] max-w-[720px] mx-auto w-full flex flex-col gap-5">
			<header className="flex items-center justify-between">
				<h1 className="text-[24px] font-bold text-ink">Saved places</h1>
				<button
					type="button"
					onClick={() => setNewListOpen(true)}
					className="text-[13px] font-semibold text-accent-dark"
				>
					+ New list
				</button>
			</header>

			{newListOpen && (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						addList();
					}}
					className="flex gap-2 fade-up"
				>
					<input
						value={newListName}
						onChange={(e) => setNewListName(e.target.value)}
						placeholder="New list name, e.g. Cheap lunch"
						aria-label="New list name"
						autoFocus
						className="input flex-1"
					/>
					<button type="submit" className="h-12 px-5 rounded-btn bg-accent text-ink font-semibold shadow-glow">
						Add
					</button>
				</form>
			)}

			<div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
				{lists.map((l) => (
					<button
						key={l}
						type="button"
						onClick={() => setActive(l)}
						aria-pressed={active === l}
						className={`h-11 px-4 rounded-chip text-[13px] font-medium shrink-0 ${
							active === l ? "bg-accent text-ink" : "bg-surface border border-border text-ink"
						}`}
					>
						{l}
					</button>
				))}
			</div>

			{shown.length === 0 ? (
				<EmptyState
					title={active === lists[0] ? "No saved places yet" : `Nothing in ${active} yet`}
					text="Tap the heart on any place to save it here."
					actions={[
						<Link
							key="find"
							href="/"
							className="h-11 px-5 rounded-btn bg-accent text-ink text-[13px] font-semibold flex items-center shadow-glow"
						>
							Find places
						</Link>,
					]}
				/>
			) : (
				<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
					{shown.map((p) => (
						<ErrorBoundary
							key={`${p.list_name}-${p.id}`}
							fallback={
								<div className="bg-surface rounded-card shadow-card p-5 text-center text-[13px] text-muted">
									This place couldn&apos;t load.
								</div>
							}
						>
							<PlaceCardGrid place={p} />
						</ErrorBoundary>
					))}
				</div>
			)}
		</main>
	);
}
