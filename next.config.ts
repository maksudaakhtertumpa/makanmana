import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// R2-8: /favicon.ico -> the bowl favicon (browsers request it by default)
	async redirects() {
		return [
			{
				source: "/favicon.ico",
				destination: "/favicon.svg",
				permanent: false,
			},
		];
	},
};

export default nextConfig;

// Enable calling `getCloudflareContext()` in `next dev`.
// See https://opennext.js.org/cloudflare/bindings#local-access-to-bindings.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
