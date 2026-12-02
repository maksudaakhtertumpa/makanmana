"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, Heart, Share2 } from "lucide-react";

export function PlaceActions({
	placeId,
	placeName,
	loggedIn,
	initialSaved,
}: {
	placeId: number;
	placeName: string;
	loggedIn: boolean;
	initialSaved: boolean;
}) {
	const router = useRouter();
	const [saved, setSaved] = useState(initialSaved);
	const [toast, setToast] = useState("");

	async function toggleSave() {
		if (!loggedIn) {
			router.push(`/login?next=/places/${placeId}`);
			return;
		}
		const res = await fetch(`/api/places/${placeId}/favourite`, {
			method: saved ? "DELETE" : "POST",
		});
		if (res.ok) {
			setSaved(!saved);
			setToast(saved ? "Removed from Saved" : "Saved to your list");
			setTimeout(() => setToast(""), 2000);
		}
	}

	async function share() {
		const url = typeof window !== "undefined" ? window.location.href : "";
		if (navigator.share) {
			try {
				await navigator.share({ title: placeName, url });
				return;
			} catch {
				// fall through to WhatsApp link
			}
		}
		window.open(
			`https://wa.me/?text=${encodeURIComponent(`${placeName} on MakanMana: ${url}`)}`,
			"_blank",
			"noopener"
		);
	}

	return (
		<div className="flex items-center gap-2">
			{toast && (
				<span className="absolute top-16 right-4 bg-ink text-white text-[12px] px-3 py-1.5 rounded-full fade-up">
					{toast}
				</span>
			)}
			<button
				type="button"
				onClick={toggleSave}
				aria-label={saved ? "Remove from saved" : "Save place"}
				aria-pressed={saved}
				className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center active:scale-[0.97] transition-transform"
			>
				<Heart
					size={20}
					strokeWidth={2}
					className={saved ? "fill-favourite text-favourite" : "text-ink"}
				/>
			</button>
			<button
				type="button"
				onClick={share}
				aria-label="Share on WhatsApp"
				className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
			>
				<Share2 size={20} strokeWidth={2} />
			</button>
			<a
				href={`/places/${placeId}/report`}
				aria-label="Report wrong info"
				className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-danger active:scale-[0.97] transition-transform"
			>
				<Flag size={20} strokeWidth={2} />
			</a>
		</div>
	);
}
