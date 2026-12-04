import { Suspense } from "react";
import { MapClient } from "./map-client";
import { listPlaces } from "@/lib/places";

export const dynamic = "force-dynamic";

export const metadata = { title: "Map · MakanMana" };

export default async function MapPage() {
	const places = await listPlaces({});
	return (
		<Suspense
			fallback={
				<div className="w-full h-full bg-map flex items-center justify-center">
					<p className="text-muted text-sm">Loading map…</p>
				</div>
			}
		>
			<MapClient places={places} />
		</Suspense>
	);
}
