import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "./auth-form";
import { FloatingPlates } from "./floating-plates";
import { Background } from "@/components/background";
import { BackButton } from "@/components/back-button";
import { LogoMark } from "@/components/logo";
import { LoginNote } from "./login-note";

export const metadata = { title: "Log in · MakanMana" };

// Login (design: Login.dc.html): one card holds the back button, logo,
// tabs and the whole form, so nothing floats on the background.
export default function LoginPage() {
	return (
		<div className="min-h-screen flex flex-col">
			<Background />
			<div className="px-5 py-6 max-w-md mx-auto w-full flex-1 flex flex-col justify-center">
				<div className="bg-surface rounded-[32px] shadow-card overflow-hidden">
					<Suspense fallback={null}>
						<LoginNote />
					</Suspense>
					<div className="px-5 pt-5">
						<BackButton />
					</div>
					<div className="relative">
						<FloatingPlates />
						<div className="relative z-10 flex flex-col items-center gap-1.5 px-6 pt-4 pb-4">
							<LogoMark size={56} radius={18} icon={28} className="shadow-glow" />
							<h1 className="text-[22px] font-bold text-ink mt-1">MakanMana</h1>
							<p className="text-[12px] text-muted">Halal food you can trust</p>
						</div>
					</div>
					<main className="flex flex-col gap-5 pb-6">
						<Suspense fallback={null}>
							<AuthForm mode="login" />
						</Suspense>
						<div className="px-6 flex flex-col gap-2">
							<p className="text-center text-[13px] text-muted min-h-[44px] flex items-center justify-center">
								New here?{" "}
								<Link href="/signup" className="text-accent-dark font-semibold">
									Create an account
								</Link>
							</p>
							<p className="text-center text-[13px] text-muted min-h-[44px] flex items-center justify-center">
								<Link href="/" className="underline">
									Browse without logging in
								</Link>
							</p>
						</div>
					</main>
				</div>
			</div>
		</div>
	);
}
