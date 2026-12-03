// S3: shared image upload validation. Only jpeg/png/webp; the stored
// extension comes from the whitelist, never the user's MIME string.
const ALLOWED_TYPES: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
};

export function allowedImage(file: File): { ok: true; ext: string } | { ok: false; reason: string } {
	if (file.size === 0) return { ok: false, reason: "Empty file." };
	if (file.size > 5 * 1024 * 1024) return { ok: false, reason: "Photo must be under 5 MB." };
	const ext = ALLOWED_TYPES[file.type];
	if (!ext) return { ok: false, reason: "Only JPEG, PNG or WebP images are allowed." };
	return { ok: true, ext };
}

export function mediaKey(prefix: string, ext: string): string {
	return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}
