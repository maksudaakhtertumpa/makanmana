// The bowl logo (design: Login.dc.html) — one SVG used everywhere:
// top bar, login/signup card, favicon.

export function Logo({
	size = 36,
	className = "",
	stroke = "#140F1F",
}: {
	size?: number;
	className?: string;
	stroke?: string;
}) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={stroke}
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className={className}
		>
			<path d="M4 11h16a8 8 0 0 1-16 0z" />
			<path d="M8 7c0-1.5 1-2 1-3" />
			<path d="M12 7c0-1.5 1-2 1-3" />
			<path d="M16 7c0-1.5 1-2 1-3" />
		</svg>
	);
}

// Yellow rounded square wrapping the bowl, as in the designs.
export function LogoMark({
	size = 40,
	radius = 12,
	icon = size * 0.5,
	className = "",
}: {
	size?: number;
	radius?: number;
	icon?: number;
	className?: string;
}) {
	return (
		<span
			className={`bg-accent flex items-center justify-center shrink-0 ${className}`}
			style={{ width: size, height: size, borderRadius: radius }}
		>
			<Logo size={icon} />
		</span>
	);
}
