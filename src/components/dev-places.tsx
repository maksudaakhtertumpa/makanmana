"use client";

import { authClient } from "@/lib/auth-client";

const halalBadge: Record<string, { label: string; className: string }> = {
	jakim: { label: "JAKIM certified", className: "bg-jakim-bg text-jakim-fg" },
	muslim_owned: { label: "Muslim-owned", className: "bg-muslim-bg text-muslim-fg" },
	pork_free: { label: "Pork-free only", className: "bg-porkfree-bg text-porkfree-fg" },
	unverified: { label: "Unverified", className: "bg-unverified-bg text-unverified-fg" },
	not_halal: { label: "Not halal", className: "bg-nothalal-bg text-nothalal-fg" },
};

type Place = {
	id: number;
	name: string;
	cuisine: string;
	address: string;
	halal_status: string;
	opening_hours: string;
};

export function DevPlaces({
	places,
	session,
}: {
	places: Place[];
	session: { user: { name: string; email: string; role: string } | null };
}) {
	return (
		<div className="flex flex-col gap-8">
			<section className="flex flex-col gap-4">
				<h2 className="text-lg font-semibold text-ink">Account (Better Auth, email + password)</h2>
				{session.user ? (
					<div className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-2">
						<p className="font-semibold text-ink">
							{session.user.name} ({session.user.role})
						</p>
						<p className="text-muted text-sm">{session.user.email}</p>
						<button
							onClick={() => authClient.signOut()}
							className="h-12 rounded-btn bg-danger text-white font-semibold px-5 self-start mt-2 active:scale-[0.97] transition-transform"
						>
							Log out
						</button>
					</div>
				) : (
					<AuthForms />
				)}
			</section>

			<section className="flex flex-col gap-4">
				<h2 className="text-lg font-semibold text-ink">
					Places in Seri Kembangan ({places.length})
				</h2>
				<div className="flex flex-col gap-3">
					{places.map((p) => {
						const badge = halalBadge[p.halal_status] ?? halalBadge.unverified;
						return (
							<div key={p.id} className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-2">
								<div className="flex items-center justify-between gap-3">
									<p className="font-semibold text-ink">{p.name}</p>
									<span className={`text-xs font-semibold rounded-full px-3 py-1 ${badge.className}`}>
										{badge.label}
									</span>
								</div>
								<p className="text-muted text-sm">{p.address}</p>
								<p className="text-muted-2 text-xs">{p.opening_hours}</p>
							</div>
						);
					})}
				</div>
			</section>
		</div>
	);
}

function AuthForms() {
	return (
		<div className="grid gap-4 sm:grid-cols-2">
			<form
				className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-3"
				onSubmit={async (e) => {
					e.preventDefault();
					const form = e.currentTarget;
					const fd = new FormData(form);
					await authClient.signUp.email({
						name: String(fd.get("name")),
						email: String(fd.get("email")),
						password: String(fd.get("password")),
					});
					window.location.reload();
				}}
			>
				<h3 className="font-semibold text-ink">Sign up</h3>
				<input name="name" placeholder="Name" required className="input" />
				<input name="email" type="email" placeholder="Email" required className="input" />
				<input
					name="password"
					type="password"
					placeholder="Password (min 8 characters)"
					minLength={8}
					required
					className="input"
				/>
				<button
					type="submit"
					className="h-12 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform"
				>
					Create account
				</button>
			</form>

			<form
				className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-3"
				onSubmit={async (e) => {
					e.preventDefault();
					const fd = new FormData(e.currentTarget);
					await authClient.signIn.email({
						email: String(fd.get("email")),
						password: String(fd.get("password")),
					});
					window.location.reload();
				}}
			>
				<h3 className="font-semibold text-ink">Log in</h3>
				<input name="email" type="email" placeholder="Email" required className="input" />
				<input name="password" type="password" placeholder="Password" required className="input" />
				<button
					type="submit"
					className="h-12 rounded-btn bg-surface border border-border text-ink font-semibold active:scale-[0.97] transition-transform"
				>
					Log in
				</button>
			</form>
		</div>
	);
}
