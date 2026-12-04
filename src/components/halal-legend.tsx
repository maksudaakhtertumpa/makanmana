import { badge } from "@/lib/halal";
import { CUISINE_GROUPS } from "@/lib/cuisine";

// Halal labels legend (Web.dc.html): laptop right column; phone collapsible.
export function HalalLegend({ collapsible = false }: { collapsible?: boolean }) {
	const body = (
		<div className="flex flex-col gap-2.5">
			{(
				[
					["jakim", "Certificate checked on the JAKIM portal or seen in shop."],
					["muslim_owned", "The owner is Muslim, told to us by a user."],
					["pork_free", "No pork on the menu; alcohol may still be served — check yourself."],
					["unverified", "Not checked yet. Please confirm before eating."],
					["not_halal", "Serves pork or alcohol."],
				] as const
			).map(([status, meaning]) => {
				const b = badge(status);
				return (
					<div key={status} className="flex items-center gap-2.5">
						<span
							className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold shrink-0 ${b.className}`}
						>
							{b.label}
						</span>
						<span className="text-[12px] text-muted">{meaning}</span>
					</div>
				);
			})}
		</div>
	);

	if (!collapsible) {
		return (
			<section className="bg-surface rounded-card shadow-card p-5">
				<h3 className="text-[15px] font-semibold text-ink mb-3">What do the labels mean?</h3>
				{body}
			</section>
		);
	}
	return (
		<details className="bg-surface rounded-card shadow-card p-4">
			<summary className="text-[14px] font-semibold text-ink cursor-pointer">
				What do the labels mean?
			</summary>
			<div className="mt-3">{body}</div>
		</details>
	);
}
