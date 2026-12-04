"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { StarInput } from "@/components/star-input";
import { useToast } from "@/components/ui";

// Review form (T12): stars with labels, 500-char counter, optional photo.
// Existing reviews are prefilled; the button becomes "Update review".
export function ReviewForm({
	placeId,
	initialRating,
	initialText,
	existingId,
}: {
	placeId: number;
	initialRating: number;
	initialText: string;
	existingId: number | null;
}) {
	const router = useRouter();
	const toast = useToast();
	const [rating, setRating] = useState(initialRating);
	const [text, setText] = useState(initialText);
	const [photo, setPhoto] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [error, setError] = useState("");
	const [posting, setPosting] = useState(false);

	function pickPhoto(file: File | null) {
		setPhoto(file);
		if (preview) URL.revokeObjectURL(preview);
		setPreview(file ? URL.createObjectURL(file) : null);
	}

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		if (!rating) {
			setError("Please pick a rating.");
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
			toast(existingId ? "Review updated" : "Thanks! Your review is live");
			router.replace(`/places/${placeId}`);
			router.refresh();
		} else {
			const data = (await res.json().catch(() => ({}))) as { error?: string };
			setError(data.error ?? "Could not post the review. Try again.");
		}
	}

	async function remove() {
		if (!existingId) return;
		if (!confirm("Delete your review? This can't be undone.")) return;
		setPosting(true);
		const res = await fetch(`/api/places/${placeId}/reviews`, { method: "DELETE" });
		setPosting(false);
		if (res.ok) {
			toast("Review deleted");
			router.replace(`/places/${placeId}`);
			router.refresh();
		} else {
			setError("Could not delete the review. Try again.");
		}
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-5">
			<StarInput value={rating} onChange={setRating} />

			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between">
					<label htmlFor="review-text" className="text-[13px] font-semibold text-ink">
						Your review
					</label>
					<span className={`text-[11px] ${text.length > 480 ? "text-danger" : "text-muted-2"}`}>
						{text.length}/500
					</span>
				</div>
				<textarea
					id="review-text"
					value={text}
					onChange={(e) => setText(e.target.value)}
					rows={4}
					maxLength={500}
					placeholder="How was the food?"
					className="input min-h-[120px] py-3 resize-none"
				/>
			</div>

			<div className="flex flex-col gap-2">
				<span className="text-[13px] font-semibold text-ink">Food photo (optional)</span>
				{preview ? (
					<div className="flex items-start gap-3 fade-up">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src={preview}
							alt="Photo preview"
							className="w-24 h-24 rounded-[16px] object-cover border border-border"
						/>
						<button
							type="button"
							onClick={() => pickPhoto(null)}
							className="h-8 px-3 rounded-chip bg-surface border border-border text-[12px] font-medium text-muted"
						>
							Remove
						</button>
					</div>
				) : (
					<label className="h-[52px] rounded-btn bg-surface border border-border flex items-center gap-2 px-4 text-sm text-muted cursor-pointer">
						<Camera size={18} className="text-accent-dark" />
						{photo ? photo.name.slice(0, 30) : "Add a photo"}
						<input
							type="file"
							accept="image/*"
							className="sr-only"
							onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)}
						/>
					</label>
				)}
			</div>

			{error && <p className="text-[13px] text-danger">{error}</p>}

			<button
				type="submit"
				disabled={posting}
				className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
			>
				{posting
					? "Posting…"
					: existingId
						? "Update review"
						: "Post review"}
			</button>

			{existingId && (
				<button
					type="button"
					onClick={remove}
					disabled={posting}
					className="h-10 flex items-center justify-center gap-2 text-[13px] font-medium text-danger"
				>
					<Trash2 size={15} /> Delete review
				</button>
			)}
		</form>
	);
}
