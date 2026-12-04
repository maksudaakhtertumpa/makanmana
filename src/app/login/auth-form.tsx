"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

// Login and Sign up tabs with underline inputs (design: Login.dc.html).
// Validation runs on blur and on submit; errors show under each field.
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
	const router = useRouter();
	const params = useSearchParams();
	const next = params.get("next") ?? "/";

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [showPw, setShowPw] = useState(false);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [formError, setFormError] = useState("");
	const [busy, setBusy] = useState(false);

	function validateField(field: string, value: string, all = { password, confirm, name }): string {
		switch (field) {
			case "name":
				if (mode === "signup" && (value.length < 2 || value.length > 50))
					return "Name must be 2 to 50 characters.";
				return "";
			case "email":
				if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
				return "";
			case "password":
				if (!value) return mode === "login" ? "Enter your password." : "Please choose a password.";
				if (mode === "signup" && value.length < 8) return "Password must be at least 8 characters.";
				return "";
			case "confirm":
				if (!value) return "Please confirm your password.";
				if (value !== all.password) return "Passwords do not match.";
				return "";
			default:
				return "";
		}
	}

	function onBlur(field: string, value: string) {
		const msg = validateField(field, value);
		setErrors((e) => {
			const next = { ...e };
			if (msg) next[field] = msg;
			else delete next[field];
			return next;
		});
	}

	function mapServerError(message: string): string {
		if (/already|exists|registered/i.test(message))
			return "This email is already registered. Log in instead?";
		if (/too many|rate|throttl/i.test(message)) return "Too many tries. Please wait a minute.";
		if (/invalid|wrong|credential|unauthor|password|email/i.test(message))
			return mode === "login" ? "Wrong email or password." : message;
		return message;
	}

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setFormError("");
		// validate everything on submit
		const fields: Array<[string, string]> =
			mode === "signup"
				? [
						["name", name],
						["email", email],
						["password", password],
						["confirm", confirm],
					]
				: [
						["email", email],
						["password", password],
					];
		const found: Record<string, string> = {};
		for (const [field, value] of fields) {
			const msg = validateField(field, value);
			if (msg) found[field] = msg;
		}
		setErrors(found);
		if (Object.keys(found).length > 0) return;

		setBusy(true);
		try {
			const res =
				mode === "signup"
					? await authClient.signUp.email({ name, email, password })
					: await authClient.signIn.email({ email, password });
			if (res.error) {
				setFormError(
					mapServerError(
						res.error.message ??
							(mode === "signup" ? "Could not create the account." : "Wrong email or password.")
					)
				);
				setBusy(false);
				return;
			}
			const first = (mode === "signup" ? name : name || "").trim().split(" ")[0];
			try {
				sessionStorage.setItem(
					"makanmana.welcome",
					first ? `Welcome, ${first}!` : "Welcome!"
				);
			} catch {}
			router.replace(next);
			router.refresh();
		} catch {
			setFormError("Network problem. Please try again.");
			setBusy(false);
		}
	}

	return (
		<div className="flex flex-col gap-5">
			<div className="flex gap-8 px-6" role="tablist" aria-label="Login or sign up">
				<Link
					href={`/login?next=${encodeURIComponent(next)}`}
					role="tab"
					aria-selected={mode === "login"}
					className={`text-[15px] min-h-[44px] flex items-end pb-1.5 border-b-[3px] ${
						mode === "login"
							? "text-ink border-accent font-semibold"
							: "text-muted-2 border-transparent"
					}`}
				>
					Login
				</Link>
				<Link
					href={`/signup?next=${encodeURIComponent(next)}`}
					role="tab"
					aria-selected={mode === "signup"}
					className={`text-[15px] min-h-[44px] flex items-end pb-1.5 border-b-[3px] ${
						mode === "signup"
							? "text-ink border-accent font-semibold"
							: "text-muted-2 border-transparent"
					}`}
				>
					Sign up
				</Link>
			</div>

			<form onSubmit={submit} noValidate className="flex flex-col gap-4 px-6">
				{mode === "signup" && (
					<Field
						id="name"
						label="Name"
						value={name}
						onChange={setName}
						onBlur={(v) => onBlur("name", v)}
						type="text"
						placeholder="Your name"
						autocomplete="name"
						error={errors.name}
					/>
				)}
				<Field
					id="email"
					label="Email"
					value={email}
					onChange={setEmail}
					onBlur={(v) => onBlur("email", v)}
					type="email"
					placeholder="you@email.com"
					autocomplete="email"
					error={errors.email}
				/>
				<Field
					id="password"
					label="Password"
					value={password}
					onChange={setPassword}
					onBlur={(v) => onBlur("password", v)}
					type={showPw ? "text" : "password"}
					placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
					autocomplete={mode === "signup" ? "new-password" : "current-password"}
					error={errors.password}
					eye={{ show: showPw, toggle: () => setShowPw((s) => !s) }}
				/>
				{mode === "signup" && (
					<Field
						id="confirm"
						label="Confirm password"
						value={confirm}
						onChange={setConfirm}
						onBlur={(v) => onBlur("confirm", v)}
						type={showPw ? "text" : "password"}
						placeholder="Repeat your password"
						autocomplete="new-password"
						error={errors.confirm}
					/>
				)}

				{formError && <p className="text-[12px] text-danger">{formError}</p>}

				<button
					type="submit"
					disabled={busy}
					className="h-14 mt-1 rounded-btn bg-accent text-ink font-semibold shadow-glow active:scale-[0.97] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
				>
					{busy && <Loader2 size={16} className="animate-spin" />}
					{busy
						? mode === "signup"
							? "Creating account…"
							: "Logging in…"
						: mode === "signup"
							? "Create account"
							: "Log in"}
				</button>
			</form>
		</div>
	);
}

function Field({
	id,
	label,
	value,
	onChange,
	onBlur,
	type,
	placeholder,
	autocomplete,
	error,
	eye,
}: {
	id: string;
	label: string;
	value: string;
	onChange: (v: string) => void;
	onBlur: (v: string) => void;
	type: string;
	placeholder: string;
	autocomplete: string;
	error?: string;
	eye?: { show: boolean; toggle: () => void };
}) {
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id} className="text-[12px] text-muted">
				{label}
			</label>
			<div className="relative flex items-center">
				<input
					id={id}
					type={type}
					value={value}
					onChange={(e) => onChange(e.target.value)}
					onBlur={(e) => onBlur(e.target.value)}
					placeholder={placeholder}
					autoComplete={autocomplete}
					aria-invalid={!!error}
					className="h-12 w-full bg-transparent border-0 border-b-[1.5px] border-[#E3DDD3] focus:border-accent-dark outline-none text-[15px] text-ink placeholder:text-muted-2 transition-colors"
				/>
				{eye && (
					<button
						type="button"
						onClick={eye.toggle}
						aria-label={eye.show ? "Hide password" : "Show password"}
						className="absolute right-0 w-11 h-11 flex items-center justify-center text-muted-2"
					>
						{eye.show ? <EyeOff size={16} /> : <Eye size={16} />}
					</button>
				)}
			</div>
			{error && <p className="text-[12px] text-danger">{error}</p>}
		</div>
	);
}
