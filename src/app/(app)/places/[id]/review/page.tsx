import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getPlace } from "@/lib/places";
import { getSessionUser, getDB } from "@/lib/server";
import { FoodIcon } from "@/components/food-icon";
import { HalalBadge } from "@/components/badges";
import { ReviewForm } from "./review-form";
import { Background } from "@/components/background";

export const dynamic = "force-dynamic";

export default async function ReviewPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) notFound();

	const user = await getSessionUser();
	if (!user) redirect(`/login?next=/places/${placeId}/review`);

	const place = await getPlace(placeId);
	if (!place) notFound();

	const db = await getDB();
	const existing = await db
		.prepare(`SELECT id, rating, text FROM reviews WHERE place_id = ? AND user_id = ?`)
		.bind(placeId, user.id)
		.first<{ id: number; rating: number; text: string }>();

	return (
		<div className="min-h-screen flex flex-col pb-[100px] md:pb-0">
			<Background />
			<header className="px-5 pt-5 md:px-[4%] max-w-[1280px] mx-auto w-full">
				<Link
					href={`/places/${placeId}`}
					aria-label="Back to place"
					className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
				>
					<ChevronLeft size={20} />
				</Link>
			</header>
			<main className="max-w-[1280px] w-full mx-auto px-5 md:px-[4%] py-4 flex flex-col gap-5">
				<h1 className="text-[24px] font-bold text-ink">
					{existing ? "Edit your review" : "Write a review"}
				</h1>

				<div className="bg-surface rounded-card shadow-card p-4 flex items-center gap-3">
					<div className="w-16 h-16 rounded-full overflow-hidden shadow-soft shrink-0">
						<FoodIcon name={place.name} cuisine={place.cuisine} size={24} />
					</div>
					<div className="min-w-0">
						<h2 className="text-[15px] font-semibold text-ink truncate">{place.name}</h2>
						<HalalBadge status={place.halal_status} className="mt-1" />
					</div>
				</div>

				<ReviewForm
					placeId={placeId}
					initialRating={existing?.rating ?? 0}
					initialText={existing?.text ?? ""}
					existingId={existing?.id ?? null}
				/>
			</main>
		</div>
	);
}
