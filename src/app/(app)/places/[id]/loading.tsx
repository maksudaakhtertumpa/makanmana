import { Skeleton } from "@/components/ui";

export default function PlaceLoading() {
	return (
		<div className="flex flex-col gap-5 px-5 md:px-[4%] max-w-[1280px] w-full mx-auto py-4">
			<Skeleton className="h-[140px] rounded-b-[36px] rounded-t-none" />
			<Skeleton className="h-[160px] rounded-full w-[160px] mx-auto" />
			<Skeleton className="h-8 w-2/3 mx-auto" />
			<div className="grid grid-cols-3 gap-2">
				{[0, 1, 2].map((i) => (
					<Skeleton key={i} className="h-[70px]" />
				))}
			</div>
			<Skeleton className="h-[120px]" />
			<Skeleton className="h-[90px]" />
		</div>
	);
}
