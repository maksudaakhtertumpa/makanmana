"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

export function LanguageForm({ current }: { current: string }) {
	const router = useRouter();
	const [lang, setLang] = useState(current === "ms" ? "ms" : "en");
	const [saving, setSaving] = useState(false);

	async function save() {
		setSaving(true);
		await fetch("/api/profile/language", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ language: lang }),
		});
		setSaving(false);
		router.push("/profile");
		router.refresh();
	}

	return (
		<div className="flex flex-col gap-3">
			{[
				{ value: "en", label: "English" },
				{ value: "ms", label: "Bahasa Melayu" },
			].map((o) => (
				<button
					key={o.value}
					type="button"
					onClick={() => setLang(o.value)}
					aria-pressed={lang === o.value}
					className={`h-[56px] rounded-btn flex items-center justify-between px-4 ${
						lang === o.value
							? "bg-accent-light border border-accent-dark/40"
							: "bg-surface border border-border"
					}`}
				>
					<span className="text-sm font-medium text-ink">{o.label}</span>
					{lang === o.value && <Check size={20} className="text-accent-dark" />}
				</button>
			))}
			<button
				type="button"
				onClick={save}
				disabled={saving}
				className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
			>
				{saving ? "Saving…" : "Save"}
			</button>
		</div>
	);
}
