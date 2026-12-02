import { MapClient } from "./map-client";
import { listPlaces } from "@/lib/places";

export const dynamic = "force-dynamic";

export const metadata = { title: "Map · MakanMana" };

export default async function MapPage() {
	const places = await listPlaces({});
	return <MapClient places={places} />;
}
