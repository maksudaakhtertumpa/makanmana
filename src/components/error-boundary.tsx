"use client";

import { Component, type ReactNode } from "react";

// Keeps one bad item (a place card, a map, a header block) from taking the
// whole page down to the global "Something went wrong" screen.
export class ErrorBoundary extends Component<
	{ children: ReactNode; fallback?: ReactNode },
	{ hasError: boolean }
> {
	state = { hasError: false };

	static getDerivedStateFromError() {
		return { hasError: true };
	}

	componentDidCatch(error: unknown) {
		console.error("[ErrorBoundary]", error);
	}

	render() {
		if (this.state.hasError) {
			return (
				this.props.fallback ?? (
					<div className="bg-surface rounded-card shadow-card p-5 text-center">
						<p className="text-[13px] text-muted">This part couldn&apos;t load. The rest of the page is fine.</p>
						<button
							type="button"
							onClick={() => this.setState({ hasError: false })}
							className="mt-3 h-11 px-5 rounded-btn bg-accent text-ink text-[13px] font-semibold shadow-glow active:scale-[0.97] transition-transform"
						>
							Try again
						</button>
					</div>
				)
			);
		}
		return this.props.children;
	}
}
