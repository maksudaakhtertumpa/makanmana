import { Shell } from "@/components/nav";
import { Background } from "@/components/background";
import { getSessionUser } from "@/lib/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
	const user = await getSessionUser();
	return (
		<Shell userName={user?.name}>
			<Background />
			{children}
		</Shell>
	);
}
