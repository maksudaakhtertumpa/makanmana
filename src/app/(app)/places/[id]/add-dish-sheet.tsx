"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Sheet, useToast } from "@/components/ui";

// Add a dish (T6): name + price + popular toggle. Users submit as pending,
// admins go live. No photos (O4: R2 not enabled).
export function AddDishSheet({
	placeId,
	loggedIn,
	onAdded,
}: {
	placeId: number;
	loggedIn: boolean;
	onAdded?: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [name, setName] = useState("");
	const [price, setPrice] = useState("");
	const [popular, setPopular] = useState(false);
	const [error, setError] = useState("");
	const [sending, setSending] = useState(false);
	const toast = useToast();

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		const n = name.trim();
		if (!n) {
			setError("Give the dish a name.");
			return;
		}
		const p = price.trim() === "" ? null : Number(price);
		if (p != null && !(p >= 0 && p <= 500)) {
			setError("Price must be RM0 to RM500.");
			return;
		}
		setSending(true);
		setError("");
		const res = await fetch(`/api/places/${placeId}/menu`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name: n, price: p, is_popular: popular }),
		});
		setSending(false);
		if (res.ok) {
			setOpen(false);
			setName("");
			setPrice("");
			setPopular(false);
			toast("Thanks! We'll add it after a quick check.");
			onAdded?.();
		} else if (res.status === 401) {
			setOpen(false);
			window.location.href = `/login?next=/places/${placeId}`;
		} else {
			const data = (await res.json().catch(() => ({}))) as { error?: string };
			setError(data.error ?? "Could not add the dish. Try again.");
		}
	}

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="h-10 px-4 rounded-btn bg-accent text-ink text-[13px] font-semibold flex items-center gap-1.5 shadow-glow active:scale-[0.97] transition-transform"
			>
				<Plus size={15} /> Add a dish
			</button>
			<Sheet open={open} onClose={() => setOpen(false)} title="Add a dish" label="Add a dish">
				<form onSubmit={submit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-1.5">
						<label htmlFor="dish-name" className="text-[12px] font-semibold text-ink">
							Dish name
						</label>
						<input
							id="dish-name"
							value={name}
							onChange={(e) => setName(e.target.value)}
							maxLength={60}
							placeholder="e.g. Nasi lemak with ayam goreng"
							className="input"
						/>
					</div>
					<div className="flex flex-col gap-1.5">
						<label htmlFor="dish-price" className="text-[12px] font-semibold text-ink">
							Price in RM (optional)
						</label>
						<input
							id="dish-price"
							value={price}
							onChange={(e) => setPrice(e.target.value)}
							inputMode="decimal"
							placeholder="e.g. 8.50"
							className="input"
						/>
					</div>
					<label className="flex items-center gap-3 text-sm text-ink cursor-pointer">
						<input
							type="checkbox"
							checked={popular}
							onChange={(e) => setPopular(e.target.checked)}
							className="accent-[#E0A800]"
						/>
						Popular dish?
					</label>
					{error && <p className="text-[13px] text-danger">{error}</p>}
					<button
						type="submit"
						disabled={sending}
						className="h-12 rounded-btn bg-accent text-ink font-semibold shadow-glow disabled:opacity-60"
					>
						{sending ? "Sending…" : "Send dish"}
					</button>
					<p className="text-[11px] text-muted-2">
						{loggedIn
							? "We check every dish before it shows on the menu."
							: "You'll need to log in first."}
					</p>
				</form>
			</Sheet>
		</>
	);
}
