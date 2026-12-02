import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/app/login/auth-form";
import { FloatingPlates } from "@/app/login/floating-plates";
import { Background } from "@/components/background";
import { BackButton } from "@/components/back-button";

export const metadata = { title: "Sign up · MakanMana" };

export default function SignupPage() {
	return (
		<div className="min-h-screen flex flex-col">
			<Background />
			<div className="px-5 pt-5 max-w-md mx-auto w-full">
				<BackButton />
			</div>
			<header className="bg-surface rounded-b-[36px] px-6 pt-6 pb-14 relative overflow-hidden shadow-card">
				<FloatingPlates />
				<div className="relative z-10 flex flex-col items-center gap-2">
					<span className="w-12 h-12 rounded-[14px] bg-accent shadow-glow flex items-center justify-center">
						<span className="text-ink font-bold text-xl">M</span>
					</span>
					<h1 className="text-[22px] font-bold text-ink">Join MakanMana</h1>
					<p className="text-[12px] text-muted">Save places, review, report and add spots</p>
				</div>
			</header>
			<main className="px-5 pt-8 flex flex-col gap-6 max-w-md mx-auto w-full flex-1">
				<Suspense fallback={null}>
					<AuthForm mode="signup" />
				</Suspense>
				<p className="text-center text-[12px] text-muted">
					<Link href="/" className="text-accent-dark font-semibold">
						Browse without an account
					</Link>
				</p>
			</main>
		</div>
	);
}
