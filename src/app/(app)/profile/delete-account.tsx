"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Sheet } from "@/components/ui";

// Delete account (T12): small red link that opens a confirm sheet where the
// user must type DELETE to enable the button.
export function DeleteAccount() {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [confirmText, setConfirmText] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	async function doDelete() {
		if (confirmText !== "DELETE" || busy) return;
		setBusy(true);
		setError("");
		const res = await fetch("/api/account/delete", { method: "POST" });
		setBusy(false);
		if (res.ok) {
			router.replace("/");
			router.refresh();
		} else {
			setError("Could not delete the account. Please try again.");
		}
	}

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="text-[12px] font-medium text-danger underline underline-offset-2 py-2 px-1 self-center"
			>
				Delete account
			</button>
			<Sheet open={open} onClose={() => setOpen(false)} title="Delete your account?" label="Delete account confirmation">
				<p className="text-[13px] text-muted">
					Your reviews and saved places will be removed. This can&apos;t be undone.
				</p>
				<div className="flex flex-col gap-2">
					<label htmlFor="delete-confirm" className="text-[12px] font-semibold text-ink">
						Type DELETE to confirm
					</label>
					<input
						id="delete-confirm"
						value={confirmText}
						onChange={(e) => setConfirmText(e.target.value)}
						placeholder="DELETE"
						className="input"
						autoComplete="off"
					/>
				</div>
				{error && <p className="text-[13px] text-danger">{error}</p>}
				<button
					type="button"
					onClick={doDelete}
					disabled={confirmText !== "DELETE" || busy}
					className="h-12 rounded-btn bg-danger text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
				>
					<Trash2 size={16} /> {busy ? "Deleting…" : "Delete my account"}
				</button>
			</Sheet>
		</>
	);
}
