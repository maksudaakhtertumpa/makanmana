"use client";

import { useState } from "react";
import { Star } from "lucide-react";

const LABELS = ["Not good", "Okay", "Good", "Really good", "Amazing"];

export function StarInput({
	value,
	onChange,
}: {
	value: number;
	onChange: (v: number) => void;
}) {
	const [hover, setHover] = useState(0);
	const shown = hover || value;
	return (
		<div className="flex flex-col items-center gap-2">
			<div className="flex gap-2" role="radiogroup" aria-label="Rating">
				{[1, 2, 3, 4, 5].map((n) => (
					<button
						key={n}
						type="button"
						role="radio"
						aria-checked={value === n}
						aria-label={`${n} star: ${LABELS[n - 1]}`}
						onClick={() => onChange(n)}
						onMouseEnter={() => setHover(n)}
						onMouseLeave={() => setHover(0)}
						className="w-11 h-11 flex items-center justify-center rounded-full active:scale-[0.97] transition-transform"
					>
						<Star
							size={30}
							strokeWidth={1.5}
							className={
								n <= shown ? "fill-accent-dark text-accent-dark" : "text-muted-2"
							}
						/>
					</button>
				))}
			</div>
			<p className="text-sm font-semibold text-ink h-5">
				{shown ? LABELS[shown - 1] : ""}
			</p>
		</div>
	);
}
