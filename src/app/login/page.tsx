import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "./auth-form";
import { FloatingPlates } from "./floating-plates";
import { Background } from "@/components/background";
import { BackButton } from "@/components/back-button";
import { LogoMark } from "@/components/logo";
import { LoginNote } from "./login-note";

export const metadata = { title: "Log in · MakanMana" };

// Login card (design: Login.dc.html): header with floating plates, bowl
// logo, tagline, tabs; form below. One card at every size.
export default function LoginPage() {
	return (
		<div className="min-h-screen flex flex-col">
			<Background />
			<div className="px-5 pt-5 max-w-md mx-auto w-full">
				<BackButton />
			</div>
			<div className="px-5 py-6 max-w-md mx-auto w-full flex-1 flex flex-col gap-4">
				<Suspense fallback={null}>
					<LoginNote />
				</Suspense>
				<header className="bg-surface rounded-[32px] shadow-card relative overflow-hidden">
					<FloatingPlates />
					<div className="relative z-10 flex flex-col items-center gap-1.5 px-6 pt-8 pb-5">
						<LogoMark size={72} radius={22} icon={36} className="shadow-glow" />
						<h1 className="text-[22px] font-bold text-ink mt-2">MakanMana</h1>
						<p className="text-[12px] text-muted">Halal food you can trust</p>
					</div>
				</header>
				<main className="flex flex-col gap-5">
					<Suspense fallback={null}>
						<AuthForm mode="login" />
					</Suspense>
					<p className="text-center text-[12px] text-muted">
						New here?{" "}
						<Link href="/signup" className="text-accent-dark font-semibold">
							Create an account
						</Link>
					</p>
					<p className="text-center text-[13px] text-muted">
						<Link href="/" className="underline">
							Browse without logging in
						</Link>
					</p>
				</main>
			</div>
		</div>
	);
}
