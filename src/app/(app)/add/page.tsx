import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getSessionUser } from "@/lib/server";
import { AddPlaceForm } from "./add-place-form";
import { Background } from "@/components/background";

export const dynamic = "force-dynamic";

export const metadata = { title: "Add a place · MakanMana" };

export default async function AddPlacePage() {
	const user = await getSessionUser();
	if (!user) redirect("/login?next=/add");

	return (
		<div className="min-h-screen flex flex-col pb-[100px] md:pb-0">
			<Background />
			<main className="flex-1 py-5 px-5 md:px-[4%] max-w-[1280px] mx-auto w-full flex flex-col gap-5">
				<header>
					<Link
						href="/profile"
						aria-label="Back to profile"
						className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
					>
						<ChevronLeft size={20} />
					</Link>
				</header>
				<h1 className="text-[24px] font-bold text-ink">Add a halal place</h1>
				<p className="text-[13px] text-muted">
					Thank you for helping! An admin checks every new place before it goes live.
				</p>
				<AddPlaceForm />
			</main>
		</div>
	);
}
