import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Info } from "lucide-react";
import { getPlace } from "@/lib/places";
import { getSessionUser } from "@/lib/server";
import { Plate } from "@/components/plate";
import { HalalBadge } from "@/components/badges";
import { ReportForm } from "./report-form";
import { Background } from "@/components/background";

export const dynamic = "force-dynamic";

const REASONS = [
	{ value: "halal_status", label: "Halal status is wrong" },
	{ value: "closed", label: "Place is closed for good" },
	{ value: "location_hours", label: "Wrong location or hours" },
	{ value: "price_menu", label: "Wrong price or menu" },
	{ value: "other", label: "Something else" },
];

export default async function ReportPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) notFound();

	const user = await getSessionUser();
	if (!user) redirect(`/login?next=/places/${placeId}/report`);

	const place = await getPlace(placeId);
	if (!place) notFound();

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
				<h1 className="text-[24px] font-bold text-ink">Report wrong info</h1>

				<div className="bg-surface rounded-card shadow-card p-4 flex items-center gap-3">
					<div className="w-16 h-16 rounded-full overflow-hidden shadow-soft shrink-0">
						<Plate name={place.name} cuisine={place.cuisine} id={place.id} size={64} />
					</div>
					<div className="min-w-0">
						<h2 className="text-[15px] font-semibold text-ink truncate">{place.name}</h2>
						<HalalBadge status={place.halal_status} className="mt-1" />
					</div>
				</div>

				<div className="bg-accent-light rounded-card p-4 flex gap-2 items-start">
					<Info size={16} className="text-accent-dark mt-0.5 shrink-0" />
					<p className="text-[12px] text-ink">
						The place keeps its label until the admin checks your report. With 3 or more
						pending halal reports, the place shows a "Being checked" note.
					</p>
				</div>

				<ReportForm placeId={placeId} reasons={REASONS} />
			</main>
		</div>
	);
}
