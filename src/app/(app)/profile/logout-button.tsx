"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
	const router = useRouter();
	return (
		<button
			type="button"
			onClick={async () => {
				await authClient.signOut();
				router.push("/");
				router.refresh();
			}}
			className="w-full bg-surface rounded-card shadow-soft h-[52px] px-4 flex items-center gap-3 text-danger active:scale-[0.97] transition-transform"
		>
			<LogOut size={20} />
			<span className="text-sm font-medium">Log out</span>
		</button>
	);
}
