"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui";

// Shows the "Welcome, {name}!" toast once after a successful login/signup.
// The message is stashed in sessionStorage by the auth form before redirect
// (toasts live in the app layout, which login pages sit outside of).
export function WelcomeToast() {
	const toast = useToast();
	const [done, setDone] = useState(false);

	useEffect(() => {
		if (done) return;
		setDone(true);
		try {
			const msg = sessionStorage.getItem("makanmana.welcome");
			if (msg) {
				sessionStorage.removeItem("makanmana.welcome");
				toast(msg);
			}
		} catch {}
	}, [toast, done]);

	return null;
}
