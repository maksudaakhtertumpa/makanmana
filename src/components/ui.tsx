"use client";

// Shared UI primitives (B8): Toast, Sheet, Skeleton, EmptyState, ScrollRow.
// Small, dependency-free, styled with the existing Tailwind v4 tokens.

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";

// ---------- Toast ----------

type ToastFn = (message: string) => void;
const ToastCtx = createContext<ToastFn>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
	const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
	const idRef = useRef(0);

	const show = useCallback<ToastFn>((text) => {
		const id = ++idRef.current;
		setToast({ id, text });
	}, []);

	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => {
			// only clear if a newer toast hasn't replaced it
			setToast((cur) => (cur && cur.id === toast.id ? null : cur));
		}, 2500);
		return () => clearTimeout(t);
	}, [toast]);

	return (
		<ToastCtx.Provider value={show}>
			{children}
			{toast && (
				<div
					role="status"
					aria-live="polite"
					className="fixed left-1/2 -translate-x-1/2 bottom-[96px] md:bottom-8 z-[3000] bg-ink text-white text-[13px] font-medium px-4 py-2.5 rounded-full shadow-card fade-up pointer-events-none max-w-[85vw] truncate"
				>
					{toast.text}
				</div>
			)}
		</ToastCtx.Provider>
	);
}

export function useToast() {
	return useContext(ToastCtx);
}

// ---------- Sheet ----------
// Bottom sheet on phone, centred modal on tablet/laptop. Esc + backdrop tap
// close it; a grab handle is shown on phone.

export function Sheet({
	open,
	onClose,
	title,
	children,
	className = "",
	label,
}: {
	open: boolean;
	onClose: () => void;
	title?: string;
	children: ReactNode;
	className?: string;
	label?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", onKey);
		// focus the sheet for keyboard users
		ref.current?.focus();
		return () => document.removeEventListener("keydown", onKey);
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-[2000] flex items-end md:items-center justify-center bg-ink/35"
			onClick={onClose}
		>
			<div
				ref={ref}
				tabIndex={-1}
				role="dialog"
				aria-modal="true"
				aria-label={label ?? title}
				onClick={(e) => e.stopPropagation()}
				className={`bg-surface w-full md:max-w-md rounded-t-[30px] md:rounded-card p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto outline-none fade-up ${className}`}
			>
				<div className="w-10 h-1.5 rounded-full bg-border mx-auto md:hidden" aria-hidden="true" />
				{title && (
					<div className="flex items-center justify-between">
						<h2 className="text-[18px] font-bold text-ink">{title}</h2>
						<button
							type="button"
							onClick={onClose}
							aria-label="Close"
							className="w-9 h-9 flex items-center justify-center rounded-full text-muted"
						>
							×
						</button>
					</div>
				)}
				{children}
			</div>
		</div>
	);
}

// ---------- Skeleton ----------

export function Skeleton({ className = "" }: { className?: string }) {
	return (
		<div className={`relative overflow-hidden bg-[#F1EDE7] rounded-card ${className}`}>
			<div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
		</div>
	);
}

// ---------- EmptyState ----------

export function EmptyState({
	title,
	text,
	actions = [],
}: {
	title: string;
	text?: string;
	actions?: ReactNode[];
}) {
	return (
		<div className="bg-surface rounded-card shadow-card p-8 flex flex-col items-center gap-3 text-center fade-up">
			<h2 className="text-[16px] font-semibold text-ink">{title}</h2>
			{text && <p className="text-[13px] text-muted max-w-xs">{text}</p>}
			{actions.length > 0 && <div className="flex gap-2 flex-wrap justify-center mt-1">{actions}</div>}
		</div>
	);
}

// ---------- ScrollRow ----------
// One horizontal row: no scrollbar, scroll-snap. On md+ shows edge fade
// indicators. Use wherever chips/cards scroll sideways.

export function ScrollRow({
	children,
	className = "",
	gap = 12,
	label,
}: {
	children: ReactNode;
	className?: string;
	gap?: number;
	label?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [atStart, setAtStart] = useState(true);
	const [atEnd, setAtEnd] = useState(false);

	const update = useCallback(() => {
		const el = ref.current;
		if (!el) return;
		setAtStart(el.scrollLeft <= 4);
		setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
	}, []);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		update();
		el.addEventListener("scroll", update, { passive: true });
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => {
			el.removeEventListener("scroll", update);
			ro.disconnect();
		};
	}, [update]);

	return (
		<div className="relative">
			<div
				ref={ref}
				role={label ? "list" : undefined}
				aria-label={label}
				className="no-scrollbar flex overflow-x-auto overscroll-x-contain px-5 md:px-0"
				style={{ gap, scrollSnapType: "x mandatory" }}
			>
				{children}
			</div>
			{!atEnd && (
				<div
					aria-hidden="true"
					className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-bg to-transparent"
				/>
			)}
			{!atStart && (
				<div
					aria-hidden="true"
					className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-bg to-transparent"
				/>
			)}
		</div>
	);
}
