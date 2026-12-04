import { Skeleton } from "@/components/ui";

export default function HomeLoading() {
	return (
		<div className="flex flex-col gap-6 px-5 md:px-[4%] max-w-[1280px] w-full mx-auto py-4">
			<Skeleton className="h-[110px] md:h-[130px] rounded-card" />
			<Skeleton className="h-[52px] rounded-[16px]" />
			<div className="flex gap-2">
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-10 w-24 rounded-chip" />
				))}
			</div>
			<div className="flex gap-2 overflow-hidden">
				{[0, 1, 2, 3, 4].map((i) => (
					<Skeleton key={i} className="h-11 w-24 rounded-chip shrink-0" />
				))}
			</div>
			<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-[180px]" />
				))}
			</div>
			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				{[0, 1, 2].map((i) => (
					<Skeleton key={i} className="h-[190px]" />
				))}
			</div>
		</div>
	);
}
