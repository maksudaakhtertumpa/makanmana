# FIXES.md — FIX-PROMPT.md status after the B8+B9 → T15 pass

Live: https://makanmana.makanmana-dev.workers.dev
Fix prompt: docs/FIX-PROMPT.md with docs/FIX-PROMPT-OVERRIDES.md (overrides win).
Earlier completed passes: P1–P7 (map focus, location, trust, hydration, Ask two-step,
Top rated, place page) and the laptop-home/Ask fixes — see git log.

Legend: **done** / partly / not done (with the overrides applied).

## Part B (foundation)

| Task | Status | Notes |
| --- | --- | --- |
| B1 tokens | done | Earlier pass: Tailwind v4 `@theme` in globals.css (no config file). |
| B2 globals.css | done | `.no-scrollbar`, shimmer, animations; reduced-motion respected. |
| B3 server helpers | done | Existing `lib/server.ts` pattern kept (getSessionUser, getDB, getR2). |
| B4 geo helpers | done | `distanceKm`, `walkMinutes`, `driveMinutes`, `priceLabel/priceText`. |
| B5 hours | done | Text hours + client-only open evaluation (P4 hydration fix). `hours_json` not added (O1: no conversion, keep `opening_hours`). |
| B6 location | done | `useUserLocation` provider, localStorage only, default Seri Kembangan (O2). |
| B7 geocoding | done | Nominatim, cached in D1, 1 req/s, real UA contact; viewbox bounded to Seri Kembangan. |
| **B8 shared components** | **done (this pass)** | `components/ui.tsx`: Toast (+`ToastProvider`/`useToast`), Sheet, Skeleton (shimmer), EmptyState, ScrollRow. Badge/HalalBadge already existed in `badges.tsx`. O4 applied: no PlaceAvatar logos (letter/FoodIcon fallbacks stay), no PlateArt redraw (Lucide circles kept). |
| **B9 nav + logo** | **done (this pass)** | Bowl Logo + LogoMark in TopBar; login/signup card uses it; favicon.svg is the bowl. BottomNav already matched the design (raised Ask AI circle). |

## Tasks

| Task | Status | Notes |
| --- | --- | --- |
| T1 database | done | `migrations/0012_menu_items.sql`, `0013_price_range.sql` (local + remote applied). O1 applied: reused `status_source/status_note/checked_at/cert_expiry`; no `halal_source/jakim_ref/cert_valid_until` columns. No seed data (O5). |
| T2 places API | done | Earlier pass: existing `/api/places` + home client filtering; `dishes` column powers dish search. |
| T3 location per user | done | Earlier pass (P2) per O2: default Seri Kembangan, non-blocking, LocationPill, 15 km banner, Nominatim area search. |
| T4 trust rules | done | Earlier pass (P3): verified-only default + remembered switch, no "not checked" noise, JAKIM proof card with real dates, expired → unverified. |
| T5 logos/photos | **skipped per O4** | No chain logos, no brands upload; letter/plate fallbacks everywhere; upload keeps "not ready" graceful state. |
| **T6 menu + Add a dish** | **done (this pass)** | `menu_items` table; Add-a-dish Sheet (name/price/popular; users → pending, admins → live); place page Menu section with Popular chips and RM prices; admin Dishes tab (approve/reject); `price_min/max` recomputed on approval and shown on cards via `priceText`. O5: no seeded dishes. |
| T7 home page | done | Earlier passes: phone Main.dc.html layout, laptop Web.dc.html two-column (hero, 4-col Popular, 3-col Nearby, sticky map+legend), Show more, unverified switch with label. |
| T8 place page | done | Earlier pass (P7): sticky Get directions (Google Maps/Waze/See on map — no Grab per O7), laptop side panel, share, save. Menu section added this pass. |
| **T9 map page** | **done (this pass)** | Grey-tiles fix (`invalidateSize` + ResizeObserver + orientationchange), halal-status pin ring colours, zoom control on md+, phone back + "Search on map" top bar, tablet/laptop 340px list of in-view places, `?place=`/`?ids=` focus kept. Marker clustering not added (no `leaflet.markercluster` dep; pins don't overlap badly at current density). |
| T9a See on map | done | Earlier pass (P1): opens focused at z17 with card open, URL sync, back works. |
| T10 Ask AI | done | Earlier passes: ILMU-only (O6), two-step understand→answer, removable chips, unverified fallback + warning, bare-number/keyword follow-ups, 15 km widening note, rate limits, 300-char cap, privacy. |
| **T11 login/signup** | **done (this pass)** | One card per design (rounded 32, floating plates fully inside, bowl logo, "Halal food you can trust"), tabs keep `?next`, per-field validation on blur+submit, password eye toggle, autocomplete tokens, server errors mapped, spinner states, welcome toast, contextual login note ("Log in to save places" etc.). |
| **T12 logged-in screens** | **done (this pass)** | Review: 0/500 counter, photo preview, Update/Delete with toasts (new DELETE endpoint), prefill. Report: honest note text, duplicate 409 with friendly message. Profile: Member since, 3 stat tiles, typed-DELETE confirm Sheet. Saved: EmptyState + "+ New list" text button. Add place: pin starts at the chosen area (O8), success screen, "Not sure" option. Admin: non-admins redirect home, dishes queue added. Language row kept (en/ms switch already works). |
| **T13 global pages** | **done (this pass)** | `not-found.tsx` (plate + Back to Home), `error.tsx` (Try again), loading skeletons for home/place/map, `manifest.json`, theme-color + viewport-fit (moved to `viewport` export per Next 16), no console.log in src. |
| **T14 responsive pass** | **done (this pass)** | 12 pages × 4 viewports (390/768/1032/1280) — zero horizontal overflow; 44px hit area on the unverified switch; contrast kept (no white-on-yellow); login card plates verified inside bounds. |
| **T15 final acceptance** | **done (this pass)** | See checks below. |

## T15 acceptance checks (production, 2026-12-04)

- Location: default Seri Kembangan + area picker + 15 km banner — pass (O2).
- Trust: verified-only defaults, proof card from real `checked_at`/`cert_expiry` — pass.
- Images: bowl logo/letter/plate fallbacks everywhere, no fork-knife placeholder on pins — pass (O4 style).
- Menu: Add-a-dish → pending → admin approve → live + price range `RM 9.50` verified end-to-end locally; dish search via `dishes` — pass.
- Map: `?place=6` opens sheet immediately; all tiles loaded at 1032px; no 0.0 km — pass.
- Ask: "what is the capital of Japan" → fixed off-topic reply; "burger" → place with reason; "10" after "burger" → follow-up with max_price 10 — pass.
- Login/signup: card, bowl logo, validation (unit-tested), next redirect — pass.
- Reviews/reports: post/edit/delete verified; duplicate reports blocked (409) — pass.
- Admin: anonymous → login redirect; `/api/admin/*` → 403 — pass.
- Console: no hydration errors (client-only time/distance rendering).
- Lighthouse: not measured in this pass (needs a headed run).

## Overrides applied

O1 (reuse evidence columns), O2 (Seri Kembangan default, non-blocking), O3 (verified default + switch, Not halal kept), O4 (no chain logos/brand upload; Lucide plate circles kept; R2 optional), O5 (no seed data), O6 (ILMU only, hard-coded), O7 (no Grab), O8 (halal options incl. Not sure; pin at chosen location), O9 (kept all working features), O10 (commits per task, deploys after each, FIXES.md at the end).

## Known gaps

- Marker clustering (T9 #3) not implemented — would need `leaflet.markercluster`; current pin density is manageable.
- Lighthouse scores not measured.
- `npm run lint` script is broken in the repo (`next lint` arg parsing); `tsc --noEmit` + `next build` were used instead.
