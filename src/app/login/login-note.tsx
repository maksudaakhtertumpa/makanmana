"use client";

import { useSearchParams } from "next/navigation";

// Soft yellow note at the top of Login explaining why the user was sent
// here, based on the ?next= path (T11).
export function LoginNote() {
	const next = useSearchParams().get("next") ?? "";

	let text = "";
	if (next.startsWith("/saved")) text = "Log in to save places";
	else if (next.startsWith("/add")) text = "Log in to add a place";
	else if (next.includes("/review")) text = "Log in to write a review";
	else if (next.includes("/report")) text = "Log in to report wrong info";
	else if (next.startsWith("/profile")) text = "Log in to see your profile";

	if (!text) return null;
	return (
		<div className="bg-accent-light rounded-card px-4 py-2.5 text-[12px] text-ink fade-up">
			{text}
		</div>
	);
}
