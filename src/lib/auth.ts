import { betterAuth } from "better-auth";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Better Auth for MakanMana: email + password only.
 * No email verification, no password reset, no social providers.
 * One instance per request because the D1 binding comes from the
 * Cloudflare request context (getCloudflareContext). The kysely
 * adapter detects the D1 binding (batch/exec/prepare) on its own.
 */
export async function createAuth() {
	const { env } = await getCloudflareContext();

	return betterAuth({
		database: env.DB,
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: false,
		},
		user: {
			// extra MakanMana columns on the default user table
			additionalFields: {
				role: { type: "string", defaultValue: "user", input: false },
				language: { type: "string", defaultValue: "en", input: false },
			},
		},
	});
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;
