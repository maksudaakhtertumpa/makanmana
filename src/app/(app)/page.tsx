import { HomeClient } from "./home-client";
import { listPlaces } from "@/lib/places";
import { placeCuisineGroup, type CuisineGroup } from "@/lib/cuisine";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
	return { title: "MakanMana · Halal food near you" };
}

export default async function HomePage() {
	const places = await listPlaces({});
	const groupCounts = new Map<CuisineGroup, number>();
	for (const p of places) {
		const g = placeCuisineGroup(p.name, p.cuisine);
		groupCounts.set(g, (groupCounts.get(g) ?? 0) + 1);
	}

	return (
		<main className="flex-1 py-5">
			<HomeClient places={places} groupCounts={groupCounts} />
		</main>
	);
}
