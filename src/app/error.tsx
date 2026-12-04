"use client";

import { FoodIcon } from "@/components/food-icon";

export default function GlobalError({ reset }: { reset: () => void }) {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center">
			<div className="float">
				<FoodIcon name="nasi lemak" cuisine="malay" size={44} />
			</div>
			<h1 className="text-[22px] font-bold text-ink">Something went wrong</h1>
			<p className="text-[13px] text-muted">
				The page hit an unexpected error. Trying again usually fixes it.
			</p>
			<button
				type="button"
				onClick={reset}
				className="h-12 px-5 rounded-btn bg-accent text-ink text-sm font-semibold shadow-glow active:scale-[0.97] transition-transform"
			>
				Try again
			</button>
		</div>
	);
}
