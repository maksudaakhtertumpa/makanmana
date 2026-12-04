// D6: forms and reading pages get a centred column instead of full width.
export function PageShell({
	width = "form",
	children,
}: {
	width?: "form" | "wide" | "full";
	children: React.ReactNode;
}) {
	const w =
		width === "form"
			? "max-w-[640px]"
			: width === "wide"
				? "max-w-[1040px]"
				: "max-w-[1200px]";
	return <main className={`${w} mx-auto w-full px-4 lg:px-8 pb-24 lg:pb-12`}>{children}</main>;
}
