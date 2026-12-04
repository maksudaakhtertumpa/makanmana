# MakanMana: priority fixes only (do these, in this order)

Details for each task are in docs/FIX-PROMPT.md (section named in brackets). docs/FIX-PROMPT-OVERRIDES.md wins over it, especially O1, O2, O3, O6, O7 and O11. Ignore every other task in FIX-PROMPT.md for now.

Before starting: `git tag before-priority-fixes`.
After EACH task: `npm run build`, check 390px and 1280px, commit `fix(P#): ...`, deploy, and tell me in one line what changed.

## P1. "See on map" opens that restaurant  [T9a]
Place page → `/map?place=ID` → map centred at zoom 17 on that place, pin highlighted, preview card already open (no tap), route drawn if GPS is on. Works for places outside the current view. URL stays in sync (tap pin / close card / refresh / Back). Ask "Show all on map" → `/map?ids=…`. Preview card: no stray "·", "Google Maps" button text, compact on phone, floating 380px card on laptop. Never "0.0 km".

## P2. Location: default Seri Kembangan + area picker  [B6, B7, T3 with override O2]
Lists always load from the default point (Seri Kembangan centre). LocationPill in the Home header (phone) and top bar (laptop) opens a sheet: Use my location (only on tap), Type an area (Nominatim, Malaysia only, cached, rate-limited, O12), recent 3 areas. Location saved in the browser only. Distances, sorting, place page and Ask use the chosen point. Denied GPS → friendly note + area search. More than 15 km away → "MakanMana covers Seri Kembangan for now".

## P3. Honest labels  [T4 with override O3]
Default lists verified only + "Show unverified places" switch (remembered). Unverified cards say "Not checked yet. Please confirm before eating." Remove every "Hours not checked" / "Price not checked" text (hide unknowns). Proof text from `status_source` with real `checked_at` / `cert_expiry`; expired certificate → amber note and treated as unverified. Halal labels legend card (Web.dc.html): laptop right column, phone collapsible "What do the labels mean?".

## P4. Hydration error  [B5 hydration fix only]
Compute "Open now"/distances on the client after mount; no #418 or other console errors on Home, Place, Map, Ask.

## P5. Ask AI  [T10 with override O6]
ILMU only (no Gemini). Two-step: understand → JSON filters (dish, cuisine, max_price, open_now, halal_min, radius, follow-up from last filters) → search our places → answer only from those places. Follow-ups ("which one is cheapest?") work. Removable filter chips under replies, place mini-cards (icon, name, distance, badge, Directions, View), "Show all on map". Empty-state chips WRAP on phone. Typing dots, Retry on error, New chat, chat kept in sessionStorage. "Basic search" shown only when ILMU was not used. Keep rate limits, 300-char cap, Malay words and typo tolerance.

## P6. Home layout  [T7]
Phone (Main.dc.html): header with LocationPill + avatar, title, search row (AI button 52×52 fully visible at 390px), quick filters incl. "Top rated" and a "Clear" button, cuisine chips, Popular row, Nearby · total + Show more + unverified switch. No visible scrollbars on any row. Laptop (Web.dc.html): `grid-cols-[1fr_360px]`, yellow hero card with "Ask MakanMana AI" button, Popular 4 columns, Nearby 3 columns, sticky right column with small map + "Open full map" + legend. Skeletons while loading.

## P7. Place page  [T8]
Phone: yellow header band with back / save / share / report buttons, icon, name, meta (rating only if reviews exist), address, info chips for known facts only, proof card, reviews card (Write / Edit your review, 2 latest, See all), sticky bottom bar Share + Get directions (sheet: Google Maps, Waze, See on map; no Grab). Laptop: 2 columns with a sticky right card (mini map, distance, walk/drive, buttons). Share with WhatsApp option. Page title "{name} · MakanMana". Unknown id → friendly not-found.

Stop after P7 and send me: a list of what is done, screenshots of Home (390 and 1280), McDonald's – The Mines place page, the map opened from "See on map", and an Ask answer.
