export type HalalStatus =
	| "jakim"
	| "muslim_owned"
	| "pork_free"
	| "unverified"
	| "not_halal";

export const HALAL_BADGE: Record<
	HalalStatus,
	{ label: string; className: string; pin: string; meaning: string }
> = {
	jakim: {
		label: "JAKIM certified",
		className: "bg-jakim-bg text-jakim-fg",
		pin: "#1F6B3A",
		// R2-6: the proof line comes from status_source (T4), never a photo
		// claim unless cert_photo_url actually exists.
		meaning: "Halal certificate issued by JAKIM",
	},
	muslim_owned: {
		label: "Muslim-owned",
		className: "bg-muslim-bg text-muslim-fg",
		pin: "#2F4A9A",
		meaning: "Owner is Muslim, not certified",
	},
	pork_free: {
		label: "Pork-free only",
		className: "bg-porkfree-bg text-porkfree-fg",
		pin: "#8A5A00",
		meaning: "No pork served; user should check",
	},
	unverified: {
		label: "Unverified",
		className: "bg-unverified-bg text-unverified-fg",
		pin: "#5D5866",
		meaning: "Not checked yet",
	},
	not_halal: {
		label: "Not halal",
		className: "bg-nothalal-bg text-nothalal-fg",
		pin: "#B42318",
		meaning: "Serves pork or alcohol; not halal",
	},
};

export function badge(status: string) {
	return HALAL_BADGE[status as HalalStatus] ?? HALAL_BADGE.unverified;
}

// Halal evidence source wording. Never claim a photo we don't have.
export const SOURCE_TEXT: Record<string, string> = {
	portal: "Checked on JAKIM Halal Portal",
	certificate: "Certificate seen in shop",
	owner: "Owner told us",
	sign: "Halal sign seen in shop",
};

export function sourceText(source: string | null): string | null {
	if (!source) return null;
	return SOURCE_TEXT[source] ?? null;
}
