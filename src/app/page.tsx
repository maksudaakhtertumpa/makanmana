export default function Home() {
	return (
		<main className="min-h-screen bg-bg p-5 flex flex-col items-center justify-center gap-6">
			<div className="w-16 h-16 rounded-full bg-accent shadow-glow" aria-hidden="true" />
			<h1 className="text-4xl font-bold text-ink">MakanMana</h1>
			<p className="text-muted text-sm text-center max-w-xs">
				Halal food finder for Seri Kembangan, Selangor. Under construction — real screens
				coming soon.
			</p>
			<a
				href="/dev"
				className="h-14 px-6 rounded-btn bg-accent text-ink font-semibold flex items-center shadow-glow active:scale-[0.97] transition-transform"
			>
				Open /dev page
			</a>
		</main>
	);
}
