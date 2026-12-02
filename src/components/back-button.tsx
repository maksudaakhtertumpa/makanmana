"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

// Back arrow that returns to the page the user came from, falling back to Home.
export function BackButton({ href = "/" }: { href?: string }) {
	const router = useRouter();
	return (
		<Link
			href={href}
			aria-label="Go back"
			onClick={(e) => {
				// if there is real history, go back; otherwise follow the href
				if (typeof window !== "undefined" && window.history.length > 1) {
					e.preventDefault();
					router.back();
				}
			}}
			className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
		>
			<ChevronLeft size={20} />
		</Link>
	);
}
