import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createAuth } from "@/lib/auth";
import { DevPlaces } from "@/components/dev-places";

export const dynamic = "force-dynamic";

export default async function DevPage() {
	const { env } = await getCloudflareContext();
	const db = env.DB;
	const h = await headers();

	const rows = await db
		.prepare(
			"SELECT id, name, cuisine, address, halal_status, opening_hours FROM places WHERE status = 'live' ORDER BY id"
		)
		.all<{
			id: number;
			name: string;
			cuisine: string;
			address: string;
			halal_status: string;
			opening_hours: string;
		}>();

	const auth = await createAuth();
	const session = await auth.api.getSession({ headers: h });

	return (
		<main className="max-w-2xl mx-auto p-5 flex flex-col gap-8">
			<header className="flex flex-col gap-2">
				<h1 className="text-2xl font-bold text-ink">MakanMana dev page</h1>
				<p className="text-muted text-sm">
					Internal smoke test: D1 places list plus Better Auth sign up and log in. The real
					screens come later.
				</p>
			</header>
			<DevPlaces
				places={rows.results ?? []}
				session={
					session?.user
						? {
								user: {
									name: session.user.name,
									email: session.user.email,
									role: session.user.role ?? "user",
								},
							}
						: { user: null }
				}
			/>
		</main>
	);
}
