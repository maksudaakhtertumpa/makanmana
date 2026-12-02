import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server";
import { LanguageForm } from "./language-form";

export const dynamic = "force-dynamic";

export default async function LanguagePage() {
	const user = await getSessionUser();
	if (!user) redirect("/login?next=/profile/language");
	return (
		<main className="flex-1 py-5 px-5 md:px-[4%] max-w-[1280px] mx-auto w-full flex flex-col gap-5">
			<h1 className="text-[24px] font-bold text-ink">Language</h1>
			<p className="text-[13px] text-muted">
				The AI chat will reply in the language you pick.
			</p>
			<LanguageForm current={user.language ?? "en"} />
		</main>
	);
}
