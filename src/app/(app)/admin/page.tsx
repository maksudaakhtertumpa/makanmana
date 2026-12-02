import { redirect } from "next/navigation";
import { getSessionUser, getDB } from "@/lib/server";
import { BackButton } from "@/components/back-button";
import { AdminClient } from "./admin-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin · MakanMana" };

export default async function AdminPage() {
	const user = await getSessionUser();
	if (!user) redirect("/login?next=/admin");
	if (user.role !== "admin") {
		return (
			<main className="flex-1 flex items-center justify-center p-5">
				<div className="bg-surface rounded-card shadow-card p-8 text-center max-w-sm">
					<h1 className="text-[18px] font-bold text-ink">Admin only</h1>
					<p className="text-[13px] text-muted mt-1">
						Your account does not have admin access. Ask the owner to set it in the database.
					</p>
				</div>
			</main>
		);
	}

	const db = await getDB();

	const pendingPlaces = (
		await db
			.prepare(
				`SELECT id, name, address, cuisine, halal_status, cert_photo_url, created_at
				 FROM places WHERE status = 'pending' ORDER BY created_at DESC`
			)
			.all()
	).results ?? [];

	const pendingReports = (
		await db
			.prepare(
				`SELECT r.id, r.reason, r.note, r.status, r.place_id, p.name AS place_name, u.name AS reporter
				 FROM reports r JOIN places p ON p.id = r.place_id JOIN user u ON u.id = r.user_id
				 WHERE r.status = 'pending' ORDER BY r.created_at DESC`
			)
			.all()
	).results ?? [];

	const reviews = (
		await db
			.prepare(
				`SELECT r.id, r.rating, r.text, r.hidden, r.place_id, p.name AS place_name, u.name AS author
				 FROM reviews r JOIN places p ON p.id = r.place_id JOIN user u ON u.id = r.user_id
				 ORDER BY r.created_at DESC LIMIT 30`
			)
			.all()
	).results ?? [];

	return (
		<AdminClient
			pendingPlaces={pendingPlaces as AdminPlace[]}
			pendingReports={pendingReports as AdminReport[]}
			reviews={reviews as AdminReview[]}
		/>
	);
}

export type AdminPlace = {
	id: number;
	name: string;
	address: string;
	cuisine: string;
	halal_status: string;
	cert_photo_url: string | null;
	created_at: string;
};

export type AdminReport = {
	id: number;
	reason: string;
	note: string;
	status: string;
	place_id: number;
	place_name: string;
	reporter: string;
};

export type AdminReview = {
	id: number;
	rating: number;
	text: string;
	hidden: number;
	place_id: number;
	place_name: string;
	author: string;
};
