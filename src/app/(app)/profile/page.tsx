import Link from "next/link";
import { redirect } from "next/navigation";
import {
	Plus,
	Star,
	Globe,
	ShieldCheck,
	LogOut,
	Trash2,
	Heart,
	MessageSquare,
	ChevronRight,
} from "lucide-react";
import { getSessionUser, getDB } from "@/lib/server";
import { LogoutButton } from "./logout-button";
import { DeleteAccount } from "./delete-account";
import { Background } from "@/components/background";

export const dynamic = "force-dynamic";

export const metadata = { title: "Profile · MakanMana" };

export default async function ProfilePage() {
	const user = await getSessionUser();
	if (!user) redirect("/login?next=/profile");

	const db = await getDB();
	const counts = await db
		.prepare(
			`SELECT
				(SELECT COUNT(*) FROM reviews WHERE user_id = ?1 AND hidden = 0) AS reviews,
				(SELECT COUNT(*) FROM favourites WHERE user_id = ?1) AS saved,
				(SELECT COUNT(*) FROM places WHERE created_by = ?1) AS added`
		)
		.bind(user.id)
		.first<{ reviews: number; saved: number; added: number }>();

	const memberSince = user.createdAt
		? new Date(user.createdAt + (user.createdAt.length === 10 ? "T00:00:00" : "")).toLocaleDateString(
				"en-MY",
				{ month: "short", year: "numeric" }
			)
		: null;

	const myReviews = (
		await db
			.prepare(
				`SELECT r.id, r.rating, r.text, r.place_id, p.name AS place_name
				 FROM reviews r JOIN places p ON p.id = r.place_id
				 WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT 5`
			)
			.bind(user.id)
			.all<{ id: number; rating: number; text: string; place_id: number; place_name: string }>()
	).results ?? [];

	return (
		<div className="min-h-screen flex flex-col pb-[100px] md:pb-0">
			<Background />

			<header className="bg-accent rounded-b-[36px] px-5 pt-8 pb-20 md:px-[4%] md:rounded-b-[48px]">
				<div className="max-w-[1280px] mx-auto relative z-10">
					<h1 className="text-[24px] font-bold text-ink">Profile</h1>
				</div>
				<div aria-hidden="true" className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/25" />
			</header>

			<main className="max-w-[1280px] mx-auto w-full px-5 md:px-[4%] -mt-12 flex flex-col gap-5 relative z-10">
				<section className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-3 fade-up">
				<div className="flex items-center gap-4">
					<div className="w-16 h-16 rounded-full bg-accent-light text-ink text-2xl font-bold flex items-center justify-center">
						{user.name.charAt(0).toUpperCase()}
					</div>
					<div className="min-w-0">
						<h2 className="text-[18px] font-semibold text-ink truncate">{user.name}</h2>
						<p className="text-[12px] text-muted truncate">{user.email}</p>
						{memberSince && (
							<p className="text-[11px] text-muted-2">Member since {memberSince}</p>
						)}
					</div>
				</div>
				<div className="grid grid-cols-3 gap-3">
					<div className="bg-bg rounded-chip p-3 flex flex-col items-center gap-0.5">
						<Star size={16} className="text-accent-dark" />
						<span className="text-[13px] font-semibold text-ink">{counts?.reviews ?? 0}</span>
						<span className="text-[10px] text-muted-2">reviews</span>
					</div>
					<div className="bg-bg rounded-chip p-3 flex flex-col items-center gap-0.5">
						<Plus size={16} className="text-accent-dark" />
						<span className="text-[13px] font-semibold text-ink">{counts?.added ?? 0}</span>
						<span className="text-[10px] text-muted-2">places added</span>
					</div>
					<div className="bg-bg rounded-chip p-3 flex flex-col items-center gap-0.5">
						<Heart size={16} className="text-favourite" />
						<span className="text-[13px] font-semibold text-ink">{counts?.saved ?? 0}</span>
						<span className="text-[10px] text-muted-2">saved</span>
					</div>
				</div>
				</section>

				<section className="flex flex-col gap-2">
					<MenuItem href="/add" icon={<Plus size={20} />} label="Add a place" />
					<MenuItem href="/saved" icon={<Heart size={20} />} label="My saved lists" />
					<MenuItem
						href="/profile/language"
						icon={<Globe size={20} />}
						label="Language · English / Malay"
					/>
					{user.role === "admin" && (
						<MenuItem href="/admin" icon={<ShieldCheck size={20} />} label="Admin queue" />
					)}
				</section>

				{myReviews.length > 0 && (
					<section className="flex flex-col gap-3">
						<h3 className="text-[17px] font-semibold text-ink">My reviews</h3>
						{myReviews.map((r) => (
							<Link
								key={r.id}
								href={`/places/${r.place_id}`}
								className="bg-surface rounded-card shadow-card p-4 flex items-center gap-3 fade-up"
							>
								<MessageSquare size={18} className="text-accent-dark shrink-0" />
								<div className="min-w-0 flex-1">
									<p className="text-[14px] font-semibold text-ink truncate">{r.place_name}</p>
									<p className="text-[12px] text-muted truncate">
										{"★".repeat(r.rating)} · {r.text || "No text"}
									</p>
								</div>
								<ChevronRight size={18} className="text-nav-inactive" />
							</Link>
						))}
					</section>
				)}

			<section className="flex flex-col gap-2 pt-2">
				<LogoutButton />
				<DeleteAccount />
			</section>
			</main>
		</div>
	);
}

function MenuItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
	return (
		<Link
			href={href}
			className="bg-surface rounded-card shadow-soft h-[56px] px-4 flex items-center gap-3 active:scale-[0.97] transition-transform"
		>
			<span className="text-accent-dark">{icon}</span>
			<span className="text-sm font-medium text-ink flex-1">{label}</span>
			<ChevronRight size={18} className="text-nav-inactive" />
		</Link>
	);
}
