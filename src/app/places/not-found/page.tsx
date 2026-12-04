import Link from "next/link";
import { FoodIcon } from "@/components/food-icon";
import { Background } from "@/components/background";

export const metadata = { title: "Place not found · MakanMana" };

// R2-8: rendered (with status 404) when the middleware detects an unknown place id.
export default function PlaceNotFound() {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center">
			<Background />
			<div className="float relative z-10">
				<FoodIcon name="mee goreng" cuisine="malay" size={48} />
			</div>
			<h1 className="text-[22px] font-bold text-ink relative z-10">Place not found</h1>
			<p className="text-[13px] text-muted relative z-10">
				That place doesn&apos;t exist in MakanMana. It may have been removed.
			</p>
			<Link
				href="/"
				className="relative z-10 h-12 px-5 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center shadow-glow"
			>
				Back to Home
			</Link>
		</div>
	);
}
