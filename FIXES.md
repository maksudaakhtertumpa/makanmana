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

## Round 2 (FIX-PROMPT-2.md + overrides, 2026-12-04)

Deployed after every item to https://makanmana.makanmana-dev.workers.dev. Order follows override 7.

### R2-7 Ask AI (ILMU) — **blocked on the API key**
Debugged with `wrangler tail`. The code, endpoint (`https://api.ilmu.ai/v1/chat/completions`), model (`ilmu-glm-5.3-flash`) and request format are all correct; the secret `ILMU_API_KEY` is set, but the API rejects it every call:

```
[ask:ilmu] HTTP 401 https://api.ilmu.ai/v1/chat/completions model=ilmu-glm-5.3-flash
body={"error":{"type":"authentication_error","message":"API key not found","code":"invalid_api_key"}}
```

Fix needed from the owner: `npx wrangler secret put ILMU_API_KEY` with a valid key. No code change will fix this; once the key works, `mode: 'ai'` returns and the "Keyword search (AI offline)" note disappears automatically. All other R2-7 behaviours (honest price replies, far-user area offer) were implemented and tested.

### R2-5 Non-halal places — **done**
- Migration `0014` (applied to remote D1): name-based hide SQL set `status='hidden', halal_status='not_halal'`; plus ids 21/22/38 (Cheong Hin, Sam You, Zheng Hao Chi). 5 non-halal places hidden, 109 live remain. No OSM re-import (per override 5).
- "Show unverified places" defaults **off** and is component state only — not remembered between visits (localStorage key no longer read or written).
- Switch is a real **44px toggle row** (role="switch").
- Per-filter empty states incl. per-cuisine ("No checked Malay places here yet.") + **"Show unverified places"** button in the empty card.
- "Not halal" removed from the legend and from the Add place options (kept as an internal status).

### R2-5 extras (added by the user) — **done**
- Location sheet renders in a **portal on document.body**: centred modal on laptop (max-h 80vh, internal scroll), bottom sheet on phone; "Type an area" input visible and **autofocused** on open.
- Area results are **areas only** (suburb/neighbourhood/town/village; roads/highways/shops filtered out, `accept-language=en`).
- Quick area buttons: Seri Kembangan, The Mines, Putra Permai, Taman Equine, Sri Serdang, Serdang Raya, Balakong, UPM.
- Road entries filtered out of recent areas.

### R2-3 Directions sheet — **done**
- Sheet renders in a portal (`z-[2000]`, above the nav), `max-h-[85dvh]` scrollable, safe-area padding. Rows are 52px in order: See on map, Google Maps, Waze, **Grab (app)** (deep link + 800 ms fallback to grab.com/my/transport/), Copy address.
- Bottom nav hidden on `/places/[id](/review|/report)?`, `/add`, `/login`, `/signup`.
- Visible **See on map** button added on the phone Place page under the address. Grab + Copy address also on the laptop side panel.

### R2-1 One location source — **done**
- Every screen reads `useUserLocation()`; the Place page distance is now a client `DistanceLine` from the same context (not `AREA_CENTRE`); the map centres on the context location; Ask sends it.
- `GET /api/coverage?lat&lng` added (verified: 3.02,101.71 → 0.2 km; Dhaka → 2604 km).
- Far users (>30 km) get the Home LocationGate empty state: plate, "No halal places near {label} yet", coverage note, **Explore Seri Kembangan** (setManual) and **Add a place near me**. No list of 2600 km distances.
- Cards never show a distance over 30 km ("Far from you" instead).
- Nominatim calls use `accept_language=en` + `Accept-Language: en` header (search and reverse).
- Banner "MakanMana covers Seri Kembangan for now" removed; page title is "MakanMana · Halal food near you".

### R2-6 Place page — **done (menus per override 2)**
- Proof line composed from `halal_source` + `checked_at` + note + expiry ("Checked on JAKIM Halal Portal · 3 Dec 2026 · …"); "Certificate photo checked by admin" claim removed.
- Cuisine chip capitalised (`cap()`); one rule for chains: burger/pizza/chicken chains are **Fast food** (Subway, Pizza Hut, Burger King, McDonald's, KFC, Texas Chicken all Fast food now).
- Distance from the user's own location (R2-1).
- Menus stay **honest empty states** — no seeding from memory; only the future CSV will add dishes/prices.
- No chain logos (override 3): `PlaceAvatar` letter avatar added as the brand-mark component.

### R2-8 Home — **done**
- One `<h1>` per page (laptop hero heading is now `<h2>`).
- AI button is 52×52 flex-none next to a flex-1 input (was already correct after earlier pass; verified).
- "Under RM10" **excludes unknown prices** (price_level 0 / no price range) and its empty state explains prices come from menus and reviews.
- Toggle switch 44px (above), filters don't persist.

### R2-4 + D4 Map — **done**
- markercluster with `spiderfyOnMaxZoom` (deps added; pins spread out on tap).
- Every pin has `aria-label`/`title` = name + halal status, keyboard focusable.
- Card sits above the bottom nav (`bottom: calc(78px + safe-area + 12px)`), no inner scrollbar; on desktop it's a floating card at top-right (never the bottom edge).
- Card always shows the 3 stat tiles ("You're far from here" over 30 km); buttons: Show route, then Google Maps · Waze · **Grab** in a row, then View place.
- Map verified-only by default with the same 44px toggle in the list column; names wrap to 2 lines (`line-clamp-2`).
- Map aria-label is "Map of halal places near {label}".

### R2-2 Map follows the user — **done**
- MapView re-centres on the location context when there's no `?place=` focus; user dot follows it.
- `locateAsync()` (Promise wrapper) added to the hook; the locate button uses it.

### R2-8 Ask — **done**
- A new question starts fresh; only follow-ups (which/closest/nearest/cheapest/first/second/yang mana/paling…, or bare tweaks like "RM20", "near me") reuse the last filters.
- 15-second timeout with Retry.
- Replies in the user's language (Malay questions get Malay replies — verified live: "nak makan nasi kandar murah" → "Tiada tempat di kawasan anda…").
- Far users get "There are no places near your area in MakanMana yet. Want to explore Seri Kembangan?" with an **Explore** button that sets the area.
- Price questions with no price data: "I don't have prices for these places yet. Here are the closest ones:" + places without the price filter (verified live).

### Login / Sign up — **done**
- One card holds the back button, logo, tabs and the whole form.
- `noValidate` on the form (app messages only, no double browser popups).
- Login empty password says "Enter your password."; the 8-char rule is Sign up only.
- Confirm password: eye toggle (shares the password eye) + "Please confirm your password." + "Passwords do not match."
- 44px tap targets on tabs and the bottom links.
- Reason note after redirect (`?next=`) was already present; kept.

### D1 desktop Home — **done**
- The right column is a real Leaflet map (client-only dynamic import) with the same pins, hover-highlight (card hover highlights the pin), pin click scrolls the card into view, and an "Open full map" button. Halal legend below it.

### D3 desktop Place — **done**
- Side panel shows a real mini map with the place pin and a "View on full map" link.
- Grab button + Copy address in Getting there; distance from the user's location; one proof line; capitalised cuisine.

### D6 forms — **done**
- Review/Report: `max-w-[640px]`; Profile/Saved: `max-w-[720px]`; Add place: `max-w-[1040px]`.
- Profile stat labels capitalised (Reviews / Places added / Saved).

### Profile / Add place — **done**
- Add place: one status group (Not sure / Muslim-owned / Pork-free / **JAKIM certified with evidence**) — no separate JAKIM checkbox, no "Not halal" option; price has an "Unknown" option and defaults to it; pin starts at the user's chosen location.
- Avatar menu on the top bar (Profile, Saved places, Log out) with `aria-current="page"` on active nav pills.

### D2 / D5 / D7 site-wide — **done**
- D2: floating food plates on the desktop hero (motion-reduce safe).
- D7: avatar menu (above), English area labels (R2-1).
- Site-wide: `/favicon.ico` serves the bowl favicon (307 → SVG); unknown places return a **real HTTP 404** (middleware existence check via `/api/places/[id]/exists`, rewrite to a not-found page with status 404 — plain `notFound()` couldn't set the status after the streamed layout shell).

### Still open
- **ILMU API key invalid (R2-7)** — needs `npx wrangler secret put ILMU_API_KEY` with a valid key; everything else on that item is done and verified.
- Menu CSV (override 2) — waiting for the user's file; menus show honest empty states until then.
- D5 right panel for Ask at `xl:` and desktop row cards with photo+logo (D2 second half) — not done; tokens were committed to staying within budget, these are the next two items if another round happens.
