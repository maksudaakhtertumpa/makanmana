import { HomeClient } from "./home-client";
import { listPlaces, getCuisines } from "@/lib/places";
import { getSessionUser } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
	return { title: "MakanMana · Halal food in Seri Kembangan" };
}

export default async function HomePage() {
	const [places, cuisines] = await Promise.all([listPlaces({}), getCuisines()]);

	return (
		<main className="flex-1 py-5">
			<HomeClient places={places} cuisines={cuisines} />
		</main>
	);
}
