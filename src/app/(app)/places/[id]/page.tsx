import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Heart, Share2, ChevronLeft, Clock, MapPin, UtensilsCrossed, Navigation } from "lucide-react";
import { getPlace } from "@/lib/places";
import { getDB, getSessionUser, logEvent } from "@/lib/server";
import { HalalBadge, Rating } from "@/components/badges";
import { FoodIcon } from "@/components/food-icon";
import { badge, sourceText } from "@/lib/halal";
import { cap, placeCuisineGroup } from "@/lib/cuisine";
import { priceLabel } from "@/lib/geo";
import { formatHours, HOURS_UNKNOWN } from "@/lib/hours";
import { PlaceActions } from "./place-actions";
import { PlaceBottomBar, PlaceSidePanel } from "./place-bottom-bar";
import { DistanceLine } from "./distance-line";
import { AddDishSheet } from "./add-dish-sheet";
import { Background } from "@/components/background";
import { ErrorBoundary } from "@/components/error-boundary";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
	const { id } = await params;
	const placeId = parseInt(id, 10);
	const place = Number.isNaN(placeId) ? null : await getPlace(placeId);
	// R2-8: abort here, before the first shell flush, so the response is a real 404
	if (!place) notFound();
	return { title: `${place.name} · MakanMana` };
}

export default async function PlacePage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const placeId = parseInt(id, 10);
	if (Number.isNaN(placeId)) notFound();
	const place = await getPlace(placeId);
	if (!place) notFound();

	const db = await getDB();
	const user = await getSessionUser();

	await logEvent({ type: "place_view", userId: user?.id ?? null, placeId });

	const reviews = (
		await db
			.prepare(
				`SELECT r.id, r.rating, r.text, r.created_at, u.name AS user_name
				 FROM reviews r JOIN user u ON u.id = r.user_id
				 WHERE r.place_id = ? AND r.hidden = 0
				 ORDER BY r.created_at DESC LIMIT 20`
			)
			.bind(placeId)
			.all<{ id: number; rating: number; text: string; created_at: string; user_name: string }>()
	).results ?? [];

	const pendingHalalReports = (
		await db
			.prepare(
				`SELECT COUNT(*) AS c FROM reports WHERE place_id = ? AND reason = 'halal_status' AND status = 'pending'`
			)
			.bind(placeId)
			.first<{ c: number }>()
	)?.c ?? 0;

	// T6: live menu items (pending dishes wait for admin approval, O5: no seed)
	const menu = (
		await db
			.prepare(
				`SELECT id, name, price, is_popular, note FROM menu_items
				 WHERE place_id = ? AND status = 'live'
				 ORDER BY is_popular DESC, name`
			)
			.bind(placeId)
			.all<{ id: number; name: string; price: number | null; is_popular: number; note: string | null }>()
	).results ?? [];

	const isFavourite = user
		? !!(await db
				.prepare(`SELECT 1 AS x FROM favourites WHERE user_id = ? AND place_id = ?`)
				.bind(user.id, placeId)
				.first())
		: false;

	// R2-1: distance is rendered by DistanceLine from the location context
	const srcText = sourceText(place.status_source);
	const expired = place.cert_expiry ? new Date(place.cert_expiry) < new Date() : false;
	// P3: an expired certificate is treated as unverified with an amber note
	const effectiveStatus =
		place.halal_status === "jakim" && expired ? "unverified" : place.halal_status;
	const formatCheckedAt = (s: string) =>
		new Date(s + (s.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-MY", {
			day: "numeric",
			month: "short",
			year: "numeric",
		});
	const b = badge(place.halal_status);

	return (
		<div className="min-h-screen flex flex-col pb-[100px] md:pb-0">
			<Background />

			{/* Yellow header band with doodles */}
			<ErrorBoundary
				fallback={
					<header className="bg-accent rounded-b-[36px] px-5 pt-5 pb-16 md:px-[4%] md:rounded-b-[48px]">
						<Link
							href="/"
							aria-label="Back to home"
							className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink"
						>
							<ChevronLeft size={20} />
						</Link>
					</header>
				}
			>
				<header className="bg-accent rounded-b-[36px] px-5 pt-5 pb-16 relative overflow-hidden md:px-[4%] md:rounded-b-[48px]">
					<div className="max-w-[1280px] mx-auto flex items-center gap-3 relative z-10">
						<Link
							href="/"
							aria-label="Back to home"
							className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink active:scale-[0.97] transition-transform"
						>
							<ChevronLeft size={20} />
						</Link>
						<div className="ml-auto flex gap-2">
							<PlaceActions
								placeId={place.id}
								placeName={place.name}
								loggedIn={!!user}
								initialSaved={isFavourite}
							/>
						</div>
					</div>
					<h1 className="sr-only">{place.name}</h1>
					{/* doodle circles */}
					<div aria-hidden="true" className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/25" />
					<div aria-hidden="true" className="absolute right-16 bottom-2 w-16 h-16 rounded-full bg-white/20" />
				</header>
			</ErrorBoundary>

			<main className="max-w-[1280px] w-full mx-auto flex gap-8 items-start px-5 md:px-[4%] -mt-12 relative z-10">
			<div className="flex-1 min-w-0 flex flex-col gap-5">
				{/* Big plate */}
				<div className="mx-auto spin-in">
					<FoodIcon name={place.name} cuisine={place.cuisine} size={64} className="shadow-card ring-4 ring-surface" />
				</div>

				<div className="text-center">
					<h2 className="text-[22px] font-semibold text-ink">{place.name}</h2>
					<div className="mt-1 flex items-center justify-center gap-3">
						<Rating value={place.avg_rating} count={place.review_count} />
						<DistanceLine lat={place.lat} lng={place.lng} />
					</div>
				</div>

				{(formatHours(place.opening_hours) || place.cuisine || priceLabel(place.price_level)) && (
					<div className="grid grid-cols-3 gap-2">
						{formatHours(place.opening_hours) && (
							<Meta icon={<Clock size={16} />} label={formatHours(place.opening_hours)} />
						)}
						{place.cuisine && <Meta icon={<UtensilsCrossed size={16} />} label={cap(placeCuisineGroup(place.name, place.cuisine))} />}
						{priceLabel(place.price_level) && (
							<Meta icon={<MapPin size={16} />} label={priceLabel(place.price_level)} />
						)}
					</div>
				)}

				{pendingHalalReports >= 3 && (
					<div className="bg-accent-light rounded-card p-4 text-[13px] text-ink">
						Being checked — several people reported the halal status of this place.
					</div>
				)}

				{/* Halal evidence card */}
				<section className="bg-surface rounded-card shadow-card p-5 flex flex-col gap-2.5">
					<HalalBadge status={effectiveStatus} />
					{expired && (
						<p className="text-[12px] font-medium text-[#B45309]">
							Certificate expired — please check again before eating.
						</p>
					)}
					{place.halal_status === "unverified" ? (
						<p className="text-[13px] text-muted">
							We couldn&apos;t verify halal certification for this outlet yet.
						</p>
					) : (
						<>
							<p className="text-[13px] text-muted">{b.meaning}</p>
					{place.address && (
						<p className="text-[13px] text-ink break-words text-center">{place.address}</p>
					)}
					{/* R2-3: a visible See on map button on phone, under the address */}
					<Link
						href={`/map?place=${place.id}`}
						className="md:hidden h-11 rounded-btn bg-surface border border-border text-ink text-[13px] font-semibold flex items-center justify-center gap-2 mx-2"
					>
						<MapPin size={15} className="text-accent-dark" /> See on map
					</Link>
							{srcText && (
								<p className="text-[12px] text-muted">
									<span className="font-semibold text-ink">Source:</span> {srcText}
								</p>
							)}
							{place.status_note && (
								<p className="text-[12px] text-muted break-words">{place.status_note}</p>
							)}
							{place.checked_at && (
								<p className="text-[12px] text-muted">
									Checked on {formatCheckedAt(place.checked_at)}
								</p>
							)}
							{place.cert_expiry && (
								<p className={`text-[12px] font-medium ${expired ? "text-danger" : "text-jakim-fg"}`}>
									{expired
										? "Certificate expired, check again"
										: `Certificate valid until ${formatCheckedAt(place.cert_expiry)}`}
								</p>
							)}
							{place.halal_status === "not_halal" && (
								<p className="text-[13px] text-danger">
									This place serves pork or alcohol and is marked not halal.
								</p>
							)}
						</>
					)}
				</section>

				{/* Menu / popular dishes (T6) */}
				<section className="flex flex-col gap-3">
					<div className="flex items-center justify-between gap-2">
						<h3 className="text-[17px] font-semibold text-ink">Menu</h3>
						<AddDishSheet placeId={place.id} loggedIn={!!user} />
					</div>
					{menu.length === 0 ? (
						<div className="bg-surface rounded-card shadow-card p-5 text-center flex flex-col gap-3 items-center">
							<p className="text-muted text-sm">No menu yet. Know what they serve?</p>
						</div>
					) : (
						<div className="bg-surface rounded-card shadow-card divide-y divide-border">
							{menu.map((m) => (
								<div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
									<div className="min-w-0">
										<span className="text-[14px] text-ink font-medium flex items-center gap-2">
											<span className="truncate">{m.name}</span>
											{m.is_popular ? (
												<span className="text-[10px] font-semibold bg-accent-light text-ink rounded-full px-2 py-0.5 shrink-0">
													Popular
												</span>
											) : null}
										</span>
										{m.note && (
											<p className="text-[11px] text-muted truncate">{m.note}</p>
										)}
									</div>
									{m.price != null && (
										<span className="text-[13px] font-bold text-ink shrink-0">
											<span className="text-[10px] text-accent-dark">RM</span> {m.price.toFixed(2)}
										</span>
									)}
								</div>
							))}
						</div>
					)}
				</section>

				{/* Reviews */}
				<section className="flex flex-col gap-3">
					<div className="flex items-center justify-between">
						<h3 className="text-[17px] font-semibold text-ink">Reviews</h3>
						{user && (
							<Link
								href={`/places/${place.id}/review`}
								className="h-10 px-4 rounded-btn bg-accent text-ink text-[13px] font-semibold flex items-center shadow-glow active:scale-[0.97] transition-transform"
							>
								Write a review
							</Link>
						)}
					</div>
					{!user && (
						<p className="text-[12px] text-muted">
							<Link href={`/login?next=/places/${place.id}`} className="text-accent-dark font-semibold">
								Log in
							</Link>{" "}
							to review or report this place.
						</p>
					)}
					{reviews.length === 0 && (
						<div className="bg-surface rounded-card shadow-card p-5 text-center">
							<p className="text-muted text-sm">No reviews yet. Be the first!</p>
						</div>
					)}
					{reviews.map((r) => (
						<div key={r.id} className="bg-surface rounded-card shadow-card p-4 flex flex-col gap-1.5 fade-up">
							<div className="flex items-center justify-between">
								<span className="text-[14px] font-semibold text-ink">{r.user_name}</span>
								<Rating value={r.rating} count={0} showCount={false} />
							</div>
							{r.text && <p className="text-[13px] text-muted">{r.text}</p>}
							<span className="text-[11px] text-muted-2">{r.created_at.slice(0, 10)}</span>
						</div>
					))}
				</section>
			</div>

			{/* laptop side panel */}
			<ErrorBoundary
				fallback={
					<aside className="hidden md:flex flex-col gap-4 w-[340px] shrink-0 sticky top-20 self-start mt-12">
						<div className="h-[200px] rounded-card shadow-card bg-map" />
					</aside>
				}
			>
				<aside className="hidden md:flex flex-col gap-4 w-[340px] shrink-0 sticky top-20 self-start mt-12">
					<PlaceSidePanel placeId={place.id} name={place.name} km={0} lat={place.lat} lng={place.lng} address={place.address} />
				</aside>
			</ErrorBoundary>
		</main>

		{/* phone sticky bottom bar */}
		<div className="md:hidden fixed bottom-[78px] inset-x-0 z-40 px-3 pb-3">
			<PlaceBottomBar
				placeId={place.id}
				placeName={place.name}
				lat={place.lat}
				lng={place.lng}
				address={place.address}
			/>
		</div>
		</div>
	);
}

function Meta({ icon, label }: { icon: React.ReactNode; label: string }) {
	return (
		<div className="bg-surface rounded-card shadow-soft p-3 flex flex-col items-center gap-1 text-center">
			<span className="text-accent-dark">{icon}</span>
			<span className="text-[11px] text-muted leading-tight">{label}</span>
		</div>
	);
}
