import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createAuth } from "@/lib/auth";
import type { Auth } from "@/lib/auth";

export type SessionUser = {
	id: string;
	name: string;
	email: string;
	role: string;
	language?: string;
	createdAt?: string;
};

export async function getSessionUser(): Promise<SessionUser | null> {
	const auth = await createAuth();
	const h = await headers();
	const session = await auth.api.getSession({ headers: h });
	if (!session?.user) return null;
	return {
		id: session.user.id,
		name: session.user.name,
		email: session.user.email,
		role: (session.user as { role?: string }).role ?? "user",
		language: (session.user as { language?: string }).language,
		createdAt: (session.user as unknown as { createdAt?: string | Date }).createdAt
			? new Date(
					(session.user as unknown as { createdAt: string | Date }).createdAt
				).toISOString()
			: undefined,
	};
}

export async function getDB(): Promise<D1Database> {
	const { env } = await getCloudflareContext();
	return env.DB;
}

export async function getR2(): Promise<R2Bucket | null> {
	const { env } = await getCloudflareContext();
	const r2 = (env as unknown as { MEDIA?: R2Bucket }).MEDIA;
	return r2 ?? null;
}

export async function getAuthInstance(): Promise<Auth> {
	return createAuth();
}

// Fire-and-forget event logging; never blocks or breaks the main action.
export async function logEvent(event: {
	type: "search" | "ask" | "place_view" | "save";
	userId?: string | null;
	query?: string | null;
	placeId?: number | null;
}): Promise<void> {
	try {
		const db = await getDB();
		await db
			.prepare(`INSERT INTO events (type, user_id, query, place_id) VALUES (?, ?, ?, ?)`)
			.bind(event.type, event.userId ?? null, event.query ?? null, event.placeId ?? null)
			.run();
	} catch {
		// event logging must never break a user action
	}
}

export { headers };
