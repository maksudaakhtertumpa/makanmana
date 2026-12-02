"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { StarInput } from "@/components/star-input";

export function ReviewForm({
	placeId,
	initialRating,
	initialText,
}: {
	placeId: number;
	initialRating: number;
	initialText: string;
}) {
	const router = useRouter();
	const [rating, setRating] = useState(initialRating);
	const [text, setText] = useState(initialText);
	const [photo, setPhoto] = useState<File | null>(null);
	const [error, setError] = useState("");
	const [posting, setPosting] = useState(false);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		if (!rating) {
			setError("Please tap the stars to rate first.");
			return;
		}
		setPosting(true);
		setError("");
		const body = new FormData();
		body.set("rating", String(rating));
		body.set("text", text);
		if (photo) body.set("photo", photo);
		const res = await fetch(`/api/places/${placeId}/reviews`, { method: "POST", body });
		setPosting(false);
		if (res.ok) {
			router.push(`/places/${placeId}`);
			router.refresh();
		} else {
			const data = (await res.json().catch(() => ({}))) as { error?: string };
			setError(data.error ?? "Could not post the review. Try again.");
		}
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-5">
			<StarInput value={rating} onChange={setRating} />

			<div className="flex flex-col gap-2">
				<label htmlFor="review-text" className="text-[13px] font-semibold text-ink">
					Your review
				</label>
				<textarea
					id="review-text"
					value={text}
					onChange={(e) => setText(e.target.value)}
					rows={4}
					maxLength={500}
					placeholder="How was the food?"
					className="input min-h-[110px] py-3 resize-none"
				/>
			</div>

			<div className="flex flex-col gap-2">
				<span className="text-[13px] font-semibold text-ink">Food photo (optional)</span>
				<label className="h-[52px] rounded-btn bg-surface border border-border flex items-center gap-2 px-4 text-sm text-muted cursor-pointer">
					<Camera size={18} className="text-accent-dark" />
					{photo ? photo.name.slice(0, 30) : "Add a photo"}
					<input
						type="file"
						accept="image/*"
						className="sr-only"
						onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
					/>
				</label>
			</div>

			{error && <p className="text-[13px] text-danger">{error}</p>}

			<button
				type="submit"
				disabled={posting}
				className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
			>
				{posting ? "Posting…" : "Post review"}
			</button>
		</form>
	);
}
