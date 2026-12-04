import { Shell } from "@/components/nav";
import { Background } from "@/components/background";
import { getSessionUser } from "@/lib/server";
import { UserLocationProvider } from "@/hooks/use-user-location";
import { ToastProvider } from "@/components/ui";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
	const user = await getSessionUser();
	return (
		<UserLocationProvider>
			<ToastProvider>
				<Shell userName={user?.name}>
					<Background />
					{children}
				</Shell>
			</ToastProvider>
		</UserLocationProvider>
	);
}
