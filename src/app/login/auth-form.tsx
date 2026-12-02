"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

// Login and Sign up tabs with underline inputs (design: Login.dc.html).
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
	const router = useRouter();
	const params = useSearchParams();
	const next = params.get("next") ?? "/";

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setError("");
		if (mode === "signup") {
			if (password.length < 8) {
				setError("Password must be at least 8 characters.");
				return;
			}
			if (password !== confirm) {
				setError("Passwords do not match.");
				return;
			}
		}
		setBusy(true);
		try {
			const res =
				mode === "signup"
					? await authClient.signUp.email({ name, email, password })
					: await authClient.signIn.email({ email, password });
			if (res.error) {
				setError(
					res.error.message ??
						(mode === "signup" ? "Could not create the account." : "Wrong email or password.")
				);
				setBusy(false);
				return;
			}
			router.push(next);
			router.refresh();
		} catch {
			setError("Network problem. Please try again.");
			setBusy(false);
		}
	}

	return (
		<div className="flex flex-col gap-5">
			<div className="flex gap-6" role="tablist" aria-label="Login or sign up">
				<Link
					href={`/login?next=${encodeURIComponent(next)}`}
					role="tab"
					aria-selected={mode === "login"}
					className={`text-[15px] font-semibold pb-2 border-b-2 ${
						mode === "login" ? "text-ink border-accent-dark" : "text-muted-2 border-transparent"
					}`}
				>
					Login
				</Link>
				<Link
					href={`/signup?next=${encodeURIComponent(next)}`}
					role="tab"
					aria-selected={mode === "signup"}
					className={`text-[15px] font-semibold pb-2 border-b-2 ${
						mode === "signup" ? "text-ink border-accent-dark" : "text-muted-2 border-transparent"
					}`}
				>
					Sign up
				</Link>
			</div>

			<form onSubmit={submit} className="flex flex-col gap-4">
				{mode === "signup" && (
					<UnderlineInput
						id="name"
						label="Name"
						value={name}
						onChange={setName}
						type="text"
						placeholder="Your name"
					/>
				)}
				<UnderlineInput
					id="email"
					label="Email"
					value={email}
					onChange={setEmail}
					type="email"
					placeholder="you@email.com"
				/>
				<UnderlineInput
					id="password"
					label="Password"
					value={password}
					onChange={setPassword}
					type="password"
					placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
				/>
				{mode === "signup" && (
					<UnderlineInput
						id="confirm"
						label="Confirm password"
						value={confirm}
						onChange={setConfirm}
						type="password"
						placeholder="Repeat your password"
					/>
				)}

				{error && <p className="text-[13px] text-danger">{error}</p>}

				<button
					type="submit"
					disabled={busy}
					className="h-14 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60"
				>
					{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
				</button>
			</form>
		</div>
	);
}

function UnderlineInput({
	id,
	label,
	value,
	onChange,
	type,
	placeholder,
}: {
	id: string;
	label: string;
	value: string;
	onChange: (v: string) => void;
	type: string;
	placeholder: string;
}) {
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id} className="text-[12px] font-semibold text-muted">
				{label}
			</label>
			<input
				id={id}
				type={type}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				required
				className="h-12 bg-transparent border-b border-border focus:border-accent-dark outline-none text-sm text-ink placeholder:text-muted-2 transition-colors"
			/>
		</div>
	);
}
