"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles } from "lucide-react";
import { ChatPlaceCard, TypingDots, type ChatPlace } from "@/components/chat-place-card";

type Message =
	| { role: "user"; text: string }
	| { role: "ai"; text: string; places: ChatPlace[]; source?: string };

const SUGGESTIONS = [
	"Cheap nasi lemak open now near me",
	"Nasi kandar murah dekat sini",
	"JAKIM certified places nearby",
	"Where can I eat supper?",
];

export function AskClient() {
	const [messages, setMessages] = useState<Message[]>([]);
	const [input, setInput] = useState("");
	const [thinking, setThinking] = useState(false);
	const endRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		endRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, thinking]);

	async function ask(question: string) {
		const q = question.trim();
		if (!q || thinking) return;
		setMessages((m) => [...m, { role: "user", text: q }]);
		setInput("");
		setThinking(true);
		try {
			const res = await fetch("/api/ask", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ question: q }),
			});
			const data = (await res.json()) as {
				reply: string;
				places: ChatPlace[];
				source?: string;
			};
			setMessages((m) => [
				...m,
				{
					role: "ai",
					text: data.reply ?? "Something went wrong.",
					places: data.places ?? [],
					source: data.source,
				},
			]);
		} catch {
			setMessages((m) => [
				...m,
				{ role: "ai", text: "Network problem. Please try again.", places: [] },
			]);
		} finally {
			setThinking(false);
		}
	}

	return (
		<div className="flex flex-col h-[calc(100vh-90px)] md:h-[calc(100vh-4rem)]">
			<header className="px-5 md:px-[4%] pt-4 pb-2 flex items-center gap-2">
				<span className="w-9 h-9 rounded-[10px] bg-accent flex items-center justify-center">
					<Sparkles size={18} className="text-ink" />
				</span>
				<div>
					<h1 className="text-[17px] font-bold text-ink leading-tight">Ask MakanMana</h1>
					<p className="text-[11px] text-muted">Answers only from our checked places</p>
				</div>
			</header>

			<div className="flex-1 overflow-y-auto px-5 md:px-[4%] py-3 flex flex-col gap-3 max-w-[1280px] w-full mx-auto">
				{messages.length === 0 && (
					<div className="bg-surface rounded-card shadow-card p-5 text-center fade-up">
						<p className="text-sm text-muted">
							Ask in English or Malay. I only answer from the places in MakanMana, so I
							never make anything up.
						</p>
					</div>
				)}
				{messages.map((m, i) =>
					m.role === "user" ? (
						<div key={i} className="self-end max-w-[85%] bg-ink text-white rounded-[20px] rounded-br-[6px] px-4 py-2.5 text-sm fade-up">
							{m.text}
						</div>
					) : (
						<div key={i} className="self-start max-w-[92%] flex flex-col gap-2">
							<div className="bg-surface rounded-card shadow-soft px-4 py-2.5 text-sm text-ink fade-up">
								{m.text}
							</div>
							<span className="text-[10px] text-muted-2 px-1">
								{m.source === "ilmu" || m.source === "gemini" ? "AI" : "Basic search"}
							</span>
							{m.places.map((p) => (
								<ChatPlaceCard key={p.id} place={p} />
							))}
						</div>
					)
				)}
				{thinking && (
					<div className="self-start">
						<TypingDots />
					</div>
				)}
				<div ref={endRef} />
			</div>

			<div className="px-5 md:px-[4%] pb-3 pt-1 flex flex-col gap-2 bg-bg/80 backdrop-blur sticky bottom-[78px] md:bottom-0">
				<div className="flex gap-2 overflow-x-auto pb-1">
					{messages.length === 0 &&
						SUGGESTIONS.map((s) => (
							<button
								key={s}
								type="button"
								onClick={() => ask(s)}
								className="h-9 px-3 rounded-chip bg-accent-light text-[12px] font-medium text-ink shrink-0 active:scale-[0.97] transition-transform"
							>
								{s}
							</button>
						))}
				</div>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						ask(input);
					}}
					className="flex gap-2"
				>
					<input
						value={input}
						onChange={(e) => setInput(e.target.value)}
						placeholder="Ask anything about halal food…"
						aria-label="Your question"
						className="input flex-1 !h-[52px]"
					/>
					<button
						type="submit"
						aria-label="Send"
						disabled={thinking || !input.trim()}
						className="w-[52px] h-[52px] rounded-[16px] bg-accent text-ink flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform disabled:opacity-50"
					>
						<Send size={20} />
					</button>
				</form>
			</div>
		</div>
	);
}
