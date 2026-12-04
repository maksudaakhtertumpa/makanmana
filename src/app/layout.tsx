import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
	variable: "--font-poppins",
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
	title: "MakanMana",
	description:
		"Halal food finder for Seri Kembangan: honest halal status, map, reviews and plain-words search.",
	manifest: "/manifest.json",
	themeColor: "#FCFAF8",
	viewport: {
		width: "device-width",
		initialScale: 1,
		viewportFit: "cover",
	},
	icons: {
		icon: "/favicon.svg",
		apple: "/favicon.svg",
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<head>
				<link rel="icon" href="/favicon.svg" type="image/svg+xml"></link>
				<meta name="theme-color" content="#FEDB71"></meta>
			</head>
			<body className={`${poppins.variable} font-sans antialiased`}>{children}</body>
		</html>
	);
}
