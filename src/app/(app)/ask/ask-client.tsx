"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Send, Sparkles, RotateCcw, X, MapPin } from "lucide-react";
import { FoodIcon } from "@/components/food-icon";
import { HalalBadge } from "@/components/badges";
import { LocationPill } from "@/components/location-pill";
import { useUserLocation } from "@/hooks/use-user-location";
import { filtersToChips, type Filters } from "@/lib/ask";

type AskPlace = {
	id: number;
	name: string;
	cuisine: string;
	dish_match: string | null;
	distance_km: number;
	halal_status: string;
	price_min: number | null;
	open_label: string | null;
};

type Message =
	| { role: "user"; text: string }
	| {
			role: "ai";
			text: string;
			places: AskPlace[];
			filters?: Filters | null;
			mode?: string;
	  };

const SUGGESTIONS = [
	"Nasi lemak under RM10",
	"JAKIM burger near me",
	"Late night supper",
	"Makan murah dekat sini",
	"Cafe near a surau",
];

const SESSION_KEY = "makanmana.ask.chat";

export function AskClient() {
	const { location, setManual } = useUserLocation();
	const [messages, setMessages] = useState<Message[]>([]);
	const [input, setInput] = useState("");
	const [thinking, setThinking] = useState(false);
	const [lastQuestion, setLastQuestion] = useState("");
	const endRef = useRef<HTMLDivElement>(null);

	// restore chat from sessionStorage
	useEffect(() => {
		try {
			const saved = sessionStorage.getItem(SESSION_KEY);
			if (saved) setMessages(JSON.parse(saved));
		} catch {}
	}, []);
	useEffect(() => {
		try {
			sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
		} catch {}
		endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
	}, [messages, thinking]);

	async function ask(question: string, overrideFilters?: Filters | null) {
		const q = question.trim();
		if (!q || thinking) return;
		setMessages((m) => [...m, { role: "user", text: q }]);
		setInput("");
		setLastQuestion(q);
		setThinking(true);
		try {
			// R2-8: a fresh question starts fresh; only follow-ups (which/nearest/
			// cheapest/bare tweaks like "RM20", "near me") reuse the last filters.
			const isFollowUp =
				overrideFilters !== undefined ||
				/\b(which|closest|nearest|cheapest|first|second|cheaper|that one|yang mana|paling|paling dekat|paling murah|mana satu)\b/i.test(q) ||
				/^(?:rm\s?\d+|\d+|near me|dekat sini|nearby|open now|buka sekarang|jakim( only| sahaja)?)$/i.test(q.trim());
			const lastAi = isFollowUp
				? [...messages].reverse().find(
						(m) => m.role === "ai" && (m as { filters?: Filters | null }).filters
					)
				: undefined;
			const last =
				lastAi && lastAi.role === "ai"
					? (lastAi as { filters?: Filters | null }).filters ?? null
					: null;
			const res = await fetch("/api/ask", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					question: q,
					lat: location.lat,
					lng: location.lng,
					last_filters: overrideFilters !== undefined ? overrideFilters : last,
				}),
			});
			const data = (await res.json()) as {
				reply: string;
				places: AskPlace[];
				filters?: Filters | null;
				mode?: string;
			};
			setMessages((m) => [
				...m,
				{
					role: "ai",
					text: data.reply ?? "Something went wrong.",
					places: data.places ?? [],
					filters: data.filters ?? null,
					mode: data.mode,
				},
			]);
		} catch {
			setMessages((m) => [...m, { role: "ai", text: "__error__", places: [] }]);
		} finally {
			setThinking(false);
		}
	}

	function removeFilterChip(f: Filters, key: string) {
		const next: Filters = { ...f, [key]: key === "max_price" || key === "radius_km" ? null : key === "open_now" ? false : key === "halal_min" ? "any" : null } as Filters;
		ask(lastQuestion, next);
	}

	function newChat() {
		setMessages([]);
		setInput("");
		setLastQuestion("");
		try {
			sessionStorage.removeItem(SESSION_KEY);
		} catch {}
	}

	return (
		<div className="flex flex-col h-[calc(100dvh-90px)] md:h-[calc(100dvh-4rem)] max-w-[760px] mx-auto w-full">
			<header className="px-5 md:px-0 pt-3 pb-2 flex items-center gap-2">
				<span className="w-10 h-10 rounded-full bg-accent flex items-center justify-center shrink-0">
					<Sparkles size={18} className="text-ink" />
				</span>
				<div className="min-w-0">
					<h1 className="text-[16px] font-semibold text-ink leading-tight">Ask MakanMana</h1>
					<p className="text-[11px] text-muted">Answers only from places in MakanMana</p>
				</div>
				<div className="ml-auto flex items-center gap-2">
					<LocationPill />
					<button
						type="button"
						onClick={newChat}
						aria-label="New chat"
						className="w-10 h-10 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
					>
						<RotateCcw size={16} />
					</button>
				</div>
			</header>

			<div className="flex-1 overflow-y-auto px-5 md:px-0 py-3 flex flex-col gap-3">
				{messages.length === 0 && (
					<div className="bg-surface rounded-card shadow-card p-6 flex flex-col items-center gap-3 text-center fade-up">
						<FoodIcon name="nasi lemak" cuisine="malay" size={36} className="float" />
						<h2 className="text-[18px] font-bold text-ink">Hi! What are you craving?</h2>
						<p className="text-[13px] text-muted max-w-xs">
							Ask in English or Malay. I only suggest places in MakanMana.
						</p>
					</div>
				)}
				{messages.map((m, i) =>
					m.role === "user" ? (
						<div
							key={i}
							className="ml-auto max-w-[80%] bg-ink text-white rounded-[20px_20px_6px_20px] px-4 py-3 text-sm fade-up"
						>
							{m.text}
						</div>
					) : (
						<div key={i} className="max-w-[88%] flex flex-col gap-2">
							{m.text === "__error__" ? (
								<div className="bg-surface shadow-soft rounded-[20px_20px_20px_6px] px-4 py-3 text-sm text-ink flex items-center gap-3">
									Something went wrong.
									<button
										type="button"
										onClick={() => ask(lastQuestion)}
										className="h-8 px-3 rounded-chip bg-accent text-ink text-[12px] font-semibold"
									>
										Retry
									</button>
								</div>
							) : (
								<div className="bg-surface shadow-soft rounded-[20px_20px_20px_6px] px-4 py-3 text-sm text-[#3A3348] fade-up">
									<ReplyText text={m.text} />
								</div>
							)}

							{m.role === "ai" && m.filters && filtersToChips(m.filters).length > 0 && (
								<div className="flex flex-wrap gap-2 px-1">
									{filtersToChips(m.filters).map((c) => (
										<button
											key={c.key}
											type="button"
											onClick={() => removeFilterChip(m.filters!, c.key)}
											aria-label={`Remove filter ${c.label}`}
											className="bg-accent-light rounded-chip px-3 h-8 text-xs text-ink flex items-center gap-1.5 active:scale-[0.97] transition-transform"
										>
											{c.label} <X size={11} />
										</button>
									))}
								</div>
							)}

							{m.role === "ai" &&
								m.places.map((p) => <PlaceMiniCard key={p.id} place={p} />)}

							{m.role === "ai" && m.places.length >= 2 && (
								<Link
									href={`/map?ids=${m.places.map((p) => p.id).join(",")}`}
									className="self-start h-9 px-3 rounded-chip bg-surface border border-border text-ink text-[12px] font-semibold flex items-center gap-1.5 active:scale-[0.97] transition-transform"
								>
									<MapPin size={13} className="text-accent-dark" /> Show all on map
								</Link>
							)}

							{m.role === "ai" && m.mode === "basic" && (
								<span className="text-[10px] text-muted-2 px-1">Keyword search (AI offline)</span>
							)}
						</div>
					)
				)}
				{thinking && <TypingDots />}
				<div ref={endRef} />
			</div>

			{messages.length === 0 && (
				<div className="flex flex-wrap gap-2 justify-center px-5 pb-2">
					{SUGGESTIONS.map((s) => (
						<button
							key={s}
							type="button"
							onClick={() => ask(s)}
							className="h-9 px-3 rounded-chip bg-accent-light text-ink text-[12px] font-medium active:scale-[0.97] transition-transform"
						>
							{s}
						</button>
					))}
				</div>
			)}

			<form
				onSubmit={(e) => {
					e.preventDefault();
					ask(input);
				}}
				className="sticky bottom-[78px] md:bottom-0 bg-bg/95 backdrop-blur pt-2 pb-3 px-5 md:px-0 flex gap-2"
			>
				<input
					value={input}
					onChange={(e) => setInput(e.target.value)}
					placeholder="Ask in English or Malay…"
					aria-label="Your question"
					className="flex-1 h-[54px] rounded-[18px] bg-surface shadow-soft px-4 text-sm text-ink placeholder:text-muted-2 outline-none"
				/>
				<button
					type="submit"
					aria-label="Send"
					disabled={thinking || !input.trim()}
					className="w-[54px] h-[54px] rounded-[18px] bg-accent text-ink flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform disabled:opacity-40"
				>
					<Send size={20} />
				</button>
			</form>
		</div>
	);
}

function ReplyText({ text }: { text: string }) {
	// Render the light markdown the model may emit: **bold**, line breaks and
	// numbered lists. Text nodes are rendered as strings, never as HTML.
	const blocks = text.split(/\n/);
	return (
		<div className="flex flex-col gap-1">
			{blocks.map((line, li) => {
				const trimmed = line.trim();
				const listMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
				const content = listMatch ? listMatch[2] : trimmed;
				if (!content) return <span key={li} className="h-1" />;
				return (
					<p key={li} className={listMatch ? "pl-4 flex gap-1.5" : ""}>
						{listMatch && <span className="font-semibold shrink-0">{listMatch[1]}.</span>}
						{content.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
							part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
								<strong key={pi}>{part.slice(2, -2)}</strong>
							) : (
								<span key={pi}>{part}</span>
							)
						)}
					</p>
				);
			})}
		</div>
	);
}

function PlaceMiniCard({ place }: { place: AskPlace }) {
	return (
		<div className="bg-surface rounded-[20px] shadow-soft p-2.5 flex gap-3 items-center fade-up">
			{/* whole card opens the place page; Directions stays its own button */}
			<Link
				href={`/places/${place.id}`}
				className="flex-1 min-w-0 flex gap-3 items-center rounded-[16px] hover:bg-bg active:scale-[0.97] transition-[background-color,transform]"
			>
				<FoodIcon name={place.name} cuisine={place.cuisine} size={24} className="shrink-0" />
				<div className="flex-1 min-w-0">
					<p className="text-sm font-semibold text-ink truncate">{place.name}</p>
					<p className="text-[11px] text-muted truncate">
						{[
							`${place.distance_km.toFixed(1)} km`,
							place.dish_match,
							place.open_label,
						]
							.filter(Boolean)
							.join(" · ")}
					</p>
					<div className="mt-1 flex gap-1.5 items-center flex-wrap">
						<HalalBadge status={place.halal_status} />
					</div>
				</div>
			</Link>
			<div className="flex flex-col gap-1.5 shrink-0">
				<Link
					href={`/map?place=${place.id}`}
					className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-accent text-ink text-center active:scale-[0.97] transition-transform"
				>
					Directions
				</Link>
			</div>
		</div>
	);
}

function TypingDots() {
	return (
		<div className="bg-surface shadow-soft rounded-[20px_20px_20px_6px] px-4 py-3 w-fit flex items-center gap-1.5">
			<span className="typing-dot" />
			<span className="typing-dot" />
			<span className="typing-dot" />
		</div>
	);
}
