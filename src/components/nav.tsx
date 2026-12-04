// Bottom nav (phone) and top bar (tablet/laptop) per the design spec.
// Ask AI is a raised 60px yellow circle in the centre on phone.

"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, MapPin, MessageCircle, Heart, User, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LocationPill } from "@/components/location-pill";
import { LogoMark } from "@/components/logo";

const ITEMS = [
	{ href: "/", label: "Home", Icon: Home },
	{ href: "/map", label: "Map", Icon: MapPin },
	{ href: "/ask", label: "Ask AI", Icon: MessageCircle },
	{ href: "/saved", label: "Saved", Icon: Heart },
	{ href: "/profile", label: "Profile", Icon: User },
];

function isActive(pathname: string, href: string) {
	if (href === "/") return pathname === "/";
	return pathname.startsWith(href);
}

export function BottomNav() {
	const pathname = usePathname();
	// R2-3: hide on detail pages and forms — the sticky place bar and the
	// form keyboard need the space, and stacked bars trap sheet buttons.
	const hide =
		/^\/places\/[^/]+(\/(review|report))?$/.test(pathname) ||
		["/add", "/login", "/signup"].includes(pathname);
	if (hide) return null;
	return (
		<nav
			aria-label="Main navigation"
			className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface rounded-t-[28px] shadow-card h-[78px] flex items-center justify-around px-2"
		>
			{ITEMS.map(({ href, label, Icon }) => {
				const active = isActive(pathname, href);
				if (label === "Ask AI") {
					return (
						<Link
							key={href}
							href={href}
							aria-label="Ask MakanMana"
							className="-mt-[60px] w-[60px] h-[60px] rounded-full bg-accent text-ink flex items-center justify-center shadow-glow active:scale-[0.97] transition-transform"
						>
							<Icon size={26} strokeWidth={2} />
						</Link>
					);
				}
				return (
					<Link
						key={href}
						href={href}
						aria-label={label}
						aria-current={active ? "page" : undefined}
						className={`flex flex-col items-center justify-center gap-0.5 w-16 h-16 ${
							active ? "text-accent-dark" : "text-nav-inactive"
						}`}
					>
						<Icon size={22} strokeWidth={2} />
						<span className="text-[10px] font-medium">{label}</span>
					</Link>
				);
			})}
		</nav>
	);
}

export function TopBar({ userName }: { userName?: string | null }) {
	const pathname = usePathname();
	return (
		<header className="hidden md:flex sticky top-0 z-40 bg-surface/95 backdrop-blur items-center gap-6 px-[4%] h-16 border-b border-border">
			<Link href="/" className="flex items-center gap-2" aria-label="MakanMana home">
				<LogoMark size={36} radius={10} icon={20} />
				<span className="font-bold text-ink text-lg">MakanMana</span>
			</Link>
			<LocationPill className="ml-2 hidden lg:flex" />
			<nav aria-label="Main navigation" className="flex items-center gap-1 ml-4">
				{ITEMS.map(({ href, label }) => {
					const active = isActive(pathname, href);
					return (
						<Link
							key={href}
							href={href}
							className={`px-4 h-10 flex items-center rounded-chip text-sm font-medium ${
								active ? "bg-accent-light text-ink" : "text-muted hover:bg-accent-light/60"
							}`}
						>
							{label}
						</Link>
					);
				})}
			</nav>
			<div className="ml-auto flex items-center gap-3">
				{userName ? (
					<Link
						href="/profile"
						aria-label="Your profile"
						className="w-10 h-10 rounded-full bg-accent-light text-ink font-semibold flex items-center justify-center"
					>
						{userName.charAt(0).toUpperCase()}
					</Link>
				) : (
					<Link
						href="/login"
						className="h-10 px-5 rounded-btn bg-accent text-ink text-sm font-semibold flex items-center shadow-glow"
					>
						Log in
					</Link>
				)}
			</div>
		</header>
	);
}

// D7: avatar opens a menu (Profile, Saved, Log out)
function AvatarMenu({ userName }: { userName: string }) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	const router = useRouter();
	useEffect(() => {
		if (!open) return;
		const close = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener("mousedown", close);
		return () => document.removeEventListener("mousedown", close);
	}, [open]);

	async function logout() {
		await authClient.signOut();
		setOpen(false);
		router.push("/");
		router.refresh();
	}

	return (
		<div className="relative" ref={ref}>
			<button
				type="button"
				onClick={() => setOpen((o) => !o)}
				aria-label="Account menu"
				aria-expanded={open}
				className="w-10 h-10 rounded-full bg-accent-light text-ink font-semibold flex items-center justify-center"
			>
				{userName.charAt(0).toUpperCase()}
			</button>
			{open && (
				<div className="absolute right-0 top-12 bg-surface rounded-card shadow-card border border-border p-2 w-44 z-50 flex flex-col">
					<p className="px-3 py-2 text-[12px] text-muted truncate">{userName}</p>
					<Link href="/profile" onClick={() => setOpen(false)} className="h-11 px-3 rounded-btn text-sm font-medium text-ink flex items-center gap-2 hover:bg-bg">
						<User size={15} /> Profile
					</Link>
					<Link href="/saved" onClick={() => setOpen(false)} className="h-11 px-3 rounded-btn text-sm font-medium text-ink flex items-center gap-2 hover:bg-bg">
						<Heart size={15} /> Saved places
					</Link>
					<button type="button" onClick={logout} className="h-11 px-3 rounded-btn text-sm font-medium text-ink flex items-center gap-2 hover:bg-bg text-left">
						<LogOut size={15} /> Log out
					</button>
				</div>
			)}
		</div>
	);
}

export function Shell({
	children,
	userName,
	hideNav = false,
	mapScreen = false,
}: {
	children: React.ReactNode;
	userName?: string | null;
	hideNav?: boolean;
	mapScreen?: boolean;
}) {
	return (
		<div className={`min-h-screen flex flex-col ${mapScreen ? "" : "pb-[130px] md:pb-0"}`}>
			<TopBar userName={userName} />
			{children}
			{!hideNav && <BottomNav />}
		</div>
	);
}
