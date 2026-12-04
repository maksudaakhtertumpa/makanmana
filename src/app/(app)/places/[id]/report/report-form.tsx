"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui";

export function ReportForm({
	placeId,
	reasons,
}: {
	placeId: number;
	reasons: { value: string; label: string }[];
}) {
	const router = useRouter();
	const toast = useToast();
	const [reason, setReason] = useState("");
	const [note, setNote] = useState("");
	const [error, setError] = useState("");
	const [sending, setSending] = useState(false);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		if (!reason) {
			setError("Please pick a reason.");
			return;
		}
		setSending(true);
		setError("");
		const res = await fetch(`/api/places/${placeId}/reports`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ reason, note }),
		});
		setSending(false);
		if (res.ok) {
			toast("Report sent. Thank you!");
			router.push(`/places/${placeId}`);
			router.refresh();
		} else if (res.status === 409) {
			toast("You already reported this. We'll check it soon.");
			router.push(`/places/${placeId}`);
		} else {
			const data = (await res.json().catch(() => ({}))) as { error?: string };
			setError(data.error ?? "Could not send the report. Try again.");
		}
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-4">
			<fieldset className="flex flex-col gap-2">
				<legend className="text-[13px] font-semibold text-ink mb-1">What is wrong?</legend>
				{reasons.map((r) => (
					<label
						key={r.value}
						className={`h-[52px] rounded-btn flex items-center gap-3 px-4 cursor-pointer ${
							reason === r.value
								? "bg-accent-light border border-accent-dark/40"
								: "bg-surface border border-border"
						}`}
					>
						<input
							type="radio"
							name="reason"
							value={r.value}
							checked={reason === r.value}
							onChange={() => setReason(r.value)}
							className="accent-[#E0A800]"
						/>
						<span className="text-sm text-ink">{r.label}</span>
					</label>
				))}
			</fieldset>

			<div className="flex flex-col gap-2">
				<label htmlFor="report-note" className="text-[13px] font-semibold text-ink">
					Note (optional)
				</label>
				<textarea
					id="report-note"
					value={note}
					onChange={(e) => setNote(e.target.value)}
					rows={3}
					maxLength={300}
					placeholder="Tell the admin what to check…"
					className="input min-h-[90px] py-3 resize-none"
				/>
			</div>

			{error && <p className="text-[13px] text-danger">{error}</p>}

			<button
				type="submit"
				disabled={sending}
				className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
			>
				{sending ? "Sending…" : "Send to admin"}
			</button>
		</form>
	);
}
