import { HomeClient } from "./home-client";
import { listPlaces } from "@/lib/places";
import { cuisineGroup, type CuisineGroup } from "@/lib/cuisine";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
	return { title: "MakanMana · Halal food in Seri Kembangan" };
}

export default async function HomePage() {
	const places = await listPlaces({});
	const groupCounts = new Map<CuisineGroup, number>();
	for (const p of places) {
		const g = cuisineGroup(p.cuisine);
		groupCounts.set(g, (groupCounts.get(g) ?? 0) + 1);
	}

	return (
		<main className="flex-1 py-5">
			<HomeClient places={places} groupCounts={groupCounts} />
		</main>
	);
}
