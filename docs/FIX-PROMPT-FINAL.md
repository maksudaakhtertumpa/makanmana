# MakanMana: final fix list (trimmed, safe for 3 days left)

Live: https://makanmana.makanmana-dev.workers.dev
Design source: `design/*.dc.html` (match sizes, colours, radii, shadows from the inline styles).

## Rules (override anything in the design mocks or older prompts)
1. Do NOT break working features: area picker, Show more, filters, JAKIM evidence card, rate limits, security headers, admin, reviews, reports, saved lists.
2. Keep the existing database columns (`status_source`, `status_note`, `checked_at`, `cert_expiry`, `opening_hours`, `price_level`). Do not add parallel columns for the same data. No big migrations.
3. Never invent data: no made-up dishes, prices, ratings, hours, logos or photos. Hide a field when it is unknown.
4. AI: use ONLY the ILMU API (`ILMU_API_KEY`, model `ilmu-glm-5.3-flash`). Do not add Gemini, OpenAI or any other provider.
5. The app's data covers Seri Kembangan only. Default location stays "Seri Kembangan centre" so anyone opening the link (judges) sees places. Users can change it with the area picker or GPS.
6. No R2 (not enabled). No chain logos (trademarks). No Grab button.
7. Work in order T1 → T9. After each task: `npm run build`, check 390, 834 and 1280 px widths, commit `fix(T#): ...`. At the end write `FIXES.md` (task, done/partly/not done, notes) and deploy.

## T1. Hydration error
Check the browser console on Home, Place, Map, Ask for React error #418. If present: compute "Open now"/"Closed" and any time-based text only on the client after mount (render a fixed-width placeholder first). Never render `new Date()`/`Date.now()`/`Math.random()` text on the server.
Done when: no #418 or other console errors on those pages.

## T2. "See on map" opens that restaurant (top priority)
- Place page "See on map" → `/map?place=ID`. Ask results with 2+ places get "Show all on map" → `/map?ids=1,2,3`.
- Map page reads `place`/`ids` (wrap in `<Suspense>` for `useSearchParams`). After the map AND data are ready: centre on the place at zoom 17 (slightly above centre so the phone sheet doesn't cover the pin), highlight its pin (bigger, yellow ring), open its preview card immediately. If the place isn't in the loaded list, fetch it and add its marker.
- Tapping a pin updates the URL (`router.replace('/map?place=ID')`); closing the card removes it. Refresh keeps the selection. Back returns to the place page.
- Preview card: no stray leading "·"; button text "Google Maps"; phone card max 46% screen height; laptop/tablet card floats `absolute right-4 bottom-4 w-[380px]`.
- If location is the default centre (not GPS), label distances "from Seri Kembangan centre". Never show "0.0 km".
Done when: Pizza Hut – The Mines → See on map opens zoomed with its card already open, no tap.

## T3. Location and area picker (keep what exists, polish)
- Location pill in the Home header (phone) and top bar (tablet/laptop): pin icon + current area name + chevron. Opens a sheet: area list, "Use my exact location" (only on tap), recent 3 areas.
- If GPS is denied: friendly note "Location is blocked. Pick your area instead." Nothing breaks.
- Saved in a browser cookie only, never in the database or logs.

## T4. Honest labels and text
- Sort: verified (jakim, muslim_owned, pork_free) first, then unverified. Keep unverified visible.
- Unverified cards: grey badge + 11px muted line "Not checked yet. Please confirm before eating."
- On cards, hide unknown hours/price instead of showing "Hours not checked"/"Price not checked". On the place page, show one muted line "Hours and price not checked yet" only when both are unknown.
- Expired `cert_expiry`: amber note "Certificate expired, being re-checked", and treat as unverified in lists.
- "Halal labels" legend card (Web.dc.html): JAKIM certified (certificate checked), Muslim-owned (owner is Muslim, not certified), Pork-free only (no pork, check yourself), Not halal, Unverified. Laptop: right column. Phone: collapsible "What do the labels mean?" under quick filters.

## T5. Home to match Main.dc.html and Web.dc.html
- Phone: header (location pill left, avatar or Log in right), title, search row (input `flex-1 min-w-0`, AI button 52×52 fully visible at 390px), quick filters, cuisine chips, Popular near you (scroll row, no scrollbar), Nearby · total, Show more.
- Horizontal rows: no visible scrollbars (`scrollbar-width:none`, hide webkit scrollbar), scroll-snap.
- Tablet: Popular as a 4-column grid, Nearby 2 columns.
- Laptop (Web.dc.html): `grid-cols-[1fr_360px]`. Left: yellow hero card with title, "Every place shows why it is halal", dark "Ask MakanMana AI" button. Right column (sticky): small non-interactive map of nearby pins + "Open full map" + the Halal labels legend.
- Letter avatar for places (initials on a soft colour), no logos.
- Cards fade in (`animate-up`, 40 ms stagger). Skeletons while loading.

## T6. Place page to match Place.dc.html
- Phone: yellow header band, back/save/share/report circle buttons, icon circle, name, `cuisine · distance · ★ rating (count)` (rating only when reviews exist), address, info chips for known facts only.
- Halal evidence card stays as built (source text from `status_source`).
- "Popular dishes" only when the `dishes` field has data. No dishes → "No menu yet."
- Reviews card: summary, Write a review / Edit your review, 2 latest reviews, empty state.
- Phone sticky bottom bar: Share + "Get directions" (sheet with Google Maps, Waze, See on map). Tablet/laptop: 2 columns, right sticky card with mini map, distance, walk/drive minutes, buttons.
- Share: `navigator.share`, fallback copy link + toast, plus WhatsApp link.
- `generateMetadata`: title "{name} · MakanMana".

## T7. Ask to match Ask.dc.html (ILMU only)
- Empty state card: "Hi! What are you craving?" + suggestion chips that WRAP (`flex flex-wrap`), never cut off: "Nasi lemak under RM10", "JAKIM burger near me", "Late night supper", "Makan murah dekat sini".
- Under each AI reply: understood-filter chips (removable ×) and place mini-cards (icon, name, distance, label, View, Directions). "Show all on map" when 2+.
- Typing indicator (3 bouncing dots). Error bubble with Retry. Input sticky above the bottom nav; Enter sends.
- Show "Basic search" only when ILMU was not used.
- Keep rate limit, 300-char cap, off-topic reply, Malay words and typo tolerance.

## T8. Login, Sign up, Profile, Saved, global
- Login/Sign up (Login.dc.html, Signup.dc.html): one centred card max 440px, bowl logo (replace the "M" letter logo everywhere), tagline "Halal food you can trust", tabs, field validation on blur and submit, show-password button, correct `autocomplete`, friendly server errors, `?next=` redirect, decorations never overlap fields.
- Profile (Profile.dc.html): member since, stats "X reviews · Y places added", rows, Delete account at the bottom with typed confirmation.
- Saved: "+ New list" text button, list chips, 2/3/4-column grid, empty state "No saved places yet".
- `not-found.tsx`, `error.tsx`, `manifest.json` (name MakanMana, theme #FEDB71, background #FCFAF8, icons 192/512) so Add to Home Screen works. aria-labels on icon buttons.
- Admin: non-admins visiting /admin are redirected to Home (APIs already return 403).

## T9. Responsive and final check
For Home, Map, Place, Ask, Login, Profile at 390×844, 834×1112, 1280×800:
- no sideways scroll, no visible scrollbars, nothing cut off, tap targets ≥ 44px, no white text on yellow
- bottom nav only on phone (hidden on place, review, report, add, login, signup); top bar on tablet/laptop
- no console errors
Then deploy and write FIXES.md.
