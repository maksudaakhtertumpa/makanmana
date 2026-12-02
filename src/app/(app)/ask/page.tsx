import { AskClient } from "./ask-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Ask MakanMana" };

export default function AskPage() {
	return (
		<div className="flex-1 flex flex-col">
			<AskClient />
		</div>
	);
}
