// Soft animated background: two drifting yellow blobs, a rotating dashed
// ring, a drifting wave line and twinkling dots. Behind content, never
// takes taps. Turns off with prefers-reduced-motion (globals.css).

export function Background({ variant = "default" }: { variant?: "default" | "map" }) {
	if (variant === "map") return null;
	return (
		<div
			aria-hidden="true"
			className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
		>
			<div className="blob blob-a" />
			<div className="blob blob-b" />
			<div className="ring" />
			<svg className="wave" viewBox="0 0 600 80" preserveAspectRatio="none">
				<path
					d="M0 40 Q 75 10 150 40 T 300 40 T 450 40 T 600 40"
					fill="none"
					stroke="#E0A800"
					strokeOpacity="0.25"
					strokeWidth="2"
					strokeDasharray="8 8"
				/>
			</svg>
			<span className="dot dot-1" />
			<span className="dot dot-2" />
			<span className="dot dot-3" />
		</div>
	);
}
