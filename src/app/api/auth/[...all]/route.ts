import { createAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export async function GET(request: Request) {
	const auth = await createAuth();
	return toNextJsHandler(auth).GET(request);
}

export async function POST(request: Request) {
	const auth = await createAuth();
	return toNextJsHandler(auth).POST(request);
}
