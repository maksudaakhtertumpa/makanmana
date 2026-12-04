# MakanMana: round 2 fixes (tested on the live app, 4 Dec, phone view 393×852)

Do these fixes first, in this order, before anything still open from FIX-PROMPT.md. Each item has **What we saw → Fix → Done when**. After each one, test at 393×852 (phone), 1032×1376 (iPad) and 1280×800 (laptop), then commit `fix(R2-#): ...`.

---

## R2-1. Location is read but not used (Home, Place, Map disagree)

**What we saw:** the user's GPS location was saved (lat 23.79, lng 90.43, Dhaka). The app still lists only Seri Kembangan places, with distances like **"2604.9 km"** on Home. The Place page says **"0.6 km away"** for the same restaurant, so it calculates from a different point. The map ignores the user completely (see R2-2).

**Fix:**
1. **One source of truth:** every screen reads the location from the location context/hook only (`useUserLocation()`). Search for any other place that computes distance (Place page, map card, Ask cards) and make it use the same `loc` and the same `km()` helper. No component may use a hard-coded or default point for distance.
2. **Coverage check:** add `GET /api/coverage?lat&lng` → `{ nearest_km, area_name, area_lat, area_lng }` (the nearest live place and its area).
3. **When the user is far from all places** (`nearest_km > 30`), don't list far-away places with huge distances. Show the Home LocationGate empty state:
   - Plate illustration + **"No halal places near {label} yet"**
   - "MakanMana currently covers **Seri Kembangan, Selangor**. More areas are coming. You can add places near you."
   - Buttons: **Explore Seri Kembangan** and **Add a place near me**
   - "Explore Seri Kembangan" calls `setManual(area_lat, area_lng, 'Seri Kembangan')`. From then on the pill shows "Seri Kembangan", and **all distances, the map and Ask use that point**. The pill sheet still offers "Use my current location" to switch back.
   - Never show a distance over 100 km anywhere. Above 30 km, show the area name instead of km.
4. **Area name language:** the pill shows "উত্তর বাড্ডা" (Bengali), because Nominatim answered in the browser language. Add `&accept-language=en` (or `ms`) to every Nominatim call, plus the header `Accept-Language: en`. The label should read "Uttar Badda".
5. Remove the text "MakanMana covers Seri Kembangan for now" from the top of Home. Use the empty state above instead.

**Done when:**
- With a far location, Home shows the "No halal places near Uttar Badda yet" state, not 2604 km lists.
- After tapping Explore Seri Kembangan, Home, Place, Map and Ask all show the same distances, measured from Seri Kembangan.
- Near Serdang (DevTools Sensors: 3.0235, 101.7160), real distances show everywhere and they match.

---

## R2-2. Map doesn't follow the user's location; the locate button does nothing

**What we saw:** `/map` always opens on The Mines, Seri Kembangan. Its label says "Map of halal places in Seri Kembangan" even though the user's location is set. Tapping **Find my location** does nothing visible: no move, no blue dot.

**Fix:**

```tsx
// MapView: centre on the user's location (or the chosen area) when there is no ?place=
useEffect(() => {
  if (!mapReady || focusId || focusIds.length) return;
  if (loc) map.setView([loc.lat, loc.lng], loc.source === 'gps' ? 15 : 14);
}, [mapReady, loc?.lat, loc?.lng]);

// user dot: add or move it whenever loc changes (GPS only)
useEffect(() => {
  if (!mapReady || !loc) return;
  if (!youMarker.current) youMarker.current = L.marker([loc.lat, loc.lng], { icon: youIcon, zIndexOffset: 2000, interactive: false }).addTo(map);
  else youMarker.current.setLatLng([loc.lat, loc.lng]);
}, [mapReady, loc?.lat, loc?.lng]);

// locate button
async function onLocate() {
  setLocating(true);                       // show a spinner in the button
  const l = await requestLocationAsync();  // a Promise version of requestLocation() from the hook
  setLocating(false);
  if (!l) { toast('Location is blocked. Allow it from the lock icon in the address bar, or type your area.'); openAreaSheet(); return; }
  map.flyTo([l.lat, l.lng], 15, { duration: 0.6 });
  if (nearestKm(l) > 30) toast('No places near you yet. Showing the nearest area.');
}
```

- Add `requestLocationAsync(): Promise<Loc | null>` to the location hook. It wraps `getCurrentPosition` and resolves after saving.
- Load places for the **visible map area**: on `moveend`, fetch `/api/places?lat=<center>&lng=<center>&radius_km=<visible radius, max 15>`, debounced 400 ms. Panning to a new area loads its places.
- The map `aria-label` is `Map of halal places near {label}`.
- The locate button is a separate 48px round white button at the bottom right, above the sheet and the bottom nav. Move it out of the search bar, where it looks like a search action.

**Done when:**
- With a GPS location, the map opens centred on the user with a pulsing blue dot.
- The locate button flies to the user, or shows the blocked message.
- Panning loads places in the new area.

---

## R2-3. Phone: the "Get directions" sheet is hidden behind the bottom nav ("See on map" can't be tapped)

**What we saw (393×852, Pizza Hut page):** tapping **Get directions** opens a sheet. Only **Google Maps** and **Waze** are visible. **See on map** sits at y 784, **under the bottom nav** (which covers y 774–852). **Grab is missing.** The sheet can't scroll, so on phone there's no way to reach See on map. The inline "See on map" link on the page is hidden on phone (width 0), so the sheet is the only path.

Also, the bottom nav still shows on the Place page, under the sticky Share / Get directions bar, so both bars stack.

**Fix:**
1. **Hide the bottom nav on detail pages:** `/places/[id]`, `/places/[id]/review`, `/places/[id]/report`, `/add`, `/login`, `/signup`.

```tsx
// BottomNav.tsx
const pathname = usePathname();
const hide = /^\/places\/[^/]+(\/(review|report))?$/.test(pathname) || ['/add', '/login', '/signup'].includes(pathname);
if (hide) return null;
```

2. **Render sheets in a portal on `document.body`**, so no parent stacking context (transform, filter, z-index) can trap them. Put the sheet above everything: `z-[2000]`, with the bottom nav at `z-40`.

```tsx
import { createPortal } from 'react-dom';
return createPortal(<div role="dialog" aria-modal="true" className="fixed inset-0 z-[2000]">...</div>, document.body);
```

3. **Sheet layout:**
   - `max-h-[85dvh] overflow-y-auto` and `padding-bottom: calc(20px + env(safe-area-inset-bottom))`, so every item is reachable.
   - Order: **See on map** (first, with a map icon), **Google Maps** (yellow), **Waze**, **Grab**, **Copy address**. Each row is 52px.
   - Grab: `grab://open?screenType=BOOKING&dropOffLatitude=LAT&dropOffLongitude=LNG`; if the app doesn't open within 800 ms, fall back to `https://www.grab.com/my/transport/`.
4. Also add a visible **See on map** button on the phone Place page, under the address (secondary button, map icon). Don't hide it on phone.

**Done when:**
- At 393×852 there's no bottom nav on the Place page.
- Get directions shows all 5 options fully, with nothing under any bar.
- See on map (from the sheet or the page button) opens `/map?place=77` with Pizza Hut's card open. That URL already works when opened directly.

---

## R2-4. Map preview card on phone

**What we saw:** opening `/map?place=77` directly now works: zoomed on Pizza Hut, card open. Good. But:
- The card has no walk/drive/distance tiles in this state, and **no Grab** button (only Google Maps and Waze).
- The bottom nav overlaps the bottom of the map. The OSM attribution sits just above it, and the card's lower part is close to it.
- Several pins at The Mines overlap and can't be told apart (no clustering at zoom 17).

**Fix:**
- The card always shows the 3 stat tiles. When the distance is over 30 km or unknown, the tiles are replaced by "You're far from here" or "Turn on location to see distance".
- Buttons: Show route, then **Google Maps · Waze · Grab** (3 in a row), then View place.
- The card sits above the bottom nav: `bottom: calc(78px + env(safe-area-inset-bottom) + 12px)`. Move the Leaflet attribution to the top-right on phone.
- Use markercluster with `spiderfyOnMaxZoom: true`, so pins that overlap at the same mall spread out when tapped.
- Replace the remaining "44"-like glyph pins with logo or plate pins (T9 in FIX-PROMPT.md).

**Done when:** at 393×852 the card is fully visible above the nav and has stats plus 3 direction buttons. Overlapping pins at The Mines spread out on tap.

---

## R2-5. Home list shows non-halal places by default

**What we saw:** the "Show unverified places" switch was **on**, and the Nearby list was full of Unverified places. These include obviously **non-halal** ones: "Restoran Bak Kut Teh Fook Hin", "**December Bak Kut Teh**" (labelled **Malay**!), "Restoran Kari Kepala Ikan Cheong Hin", "Restoran Zheng Hao Chi", "Sam You Seafood". For a halal app, this is the most serious trust bug.

**Fix:**
1. **The switch defaults to off** and is **not remembered** between visits. Each visit starts verified-only. Store it in component state, not localStorage.
2. **Data cleanup (migration + script):** set `status='hidden'` for places whose name or OSM tags show they're not halal:

```sql
UPDATE places SET status='hidden', halal_status='not_halal'
WHERE status='live' AND halal_status='unverified' AND (
  LOWER(name) LIKE '%bak kut teh%' OR LOWER(name) LIKE '%pork%' OR LOWER(name) LIKE '%babi%' OR
  LOWER(name) LIKE '%char siu%' OR LOWER(name) LIKE '%siew yoke%' OR LOWER(name) LIKE '%beer%' OR
  LOWER(name) LIKE '%bar & %' OR LOWER(name) LIKE '%pub%' OR LOWER(name) LIKE '%wine%'
);
```

   - Also re-import the OSM seed with only `diet:halal=yes|only` OR `cuisine` in (malay, indian_muslim, mamak, arab, middle_eastern, yemeni, turkish, pakistani, indonesian). Plain `chinese`/`seafood` places without a halal tag go into an **admin review queue** instead of the public list.
   - Fix the wrong cuisines (for example "December Bak Kut Teh" as Malay). Use `cuisine='other'` when unknown, never guess.
3. **Unverified places are never shown on the map, in Popular or in Ask** unless the switch is on. When it's on, keep the warning line on every unverified card.

**Done when:**
- A fresh visit shows only JAKIM, Muslim-owned and Pork-free places.
- With the switch on, no Bak Kut Teh, pork, beer or pub place appears anywhere.
- "December Bak Kut Teh" is hidden.

---

## R2-6. Place page details still wrong

**What we saw on Pizza Hut:**
- The proof card says "**Certificate photo checked by admin**" while the source is "Checked on JAKIM Halal Portal".
- The cuisine chip says "**western**" (lowercase).
- "0.6 km away" doesn't match Home (R2-1).
- The menu is empty ("No menu yet") even for this well-known chain.
- There's still no logo or food photo (generic pizza icon).

**Fix:**
- Proof text comes from `halal_source` (T4 in FIX-PROMPT.md). For this place: "Checked on JAKIM Halal Portal · 3 Dec 2026 · Ref 3010152 · Valid until 15 May 2028". Remove the "Certificate photo checked by admin" line unless a photo exists.
- Capitalise the cuisine everywhere with `cap()`.
- Seed real menus with prices for the verified chains near campus (Pizza Hut, KFC, McDonald's, Subway, Texas Chicken, Domino's, Burger King) from their official Malaysian menus, 4 to 6 items each.
- Upload the chain logos once (Admin → Brands) and show them on cards, pins and this page (T5).

**Done when:** the Pizza Hut page shows the correct proof line, "Western", a matching distance, a real menu with RM prices, and the Pizza Hut logo.

---

## R2-7. Ask AI still in "Basic search"

**What we saw:** "Nasi lemak under RM10" → "No places at that price yet. Try without a price limit?" plus **"Basic search"**. The AI model is still not being called. And because menus are empty, every price question fails.

**Fix:**
- Check the secrets exist (`wrangler secret list`). There must be `GEMINI_API_KEY`, or `ILMU_API_KEY` + `ILMU_API_URL` + `ILMU_MODEL`.
- Log the model response status in `/api/ask` (`console.log('ask model', provider, status)`) and fix the request format until `mode: 'ai'`.
- **Gemini quick test from the Worker:**

```ts
const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
  { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }] }) });
console.log('gemini', r.status, await r.text());
```

- When a price filter finds nothing because **prices are unknown** (not because they're too high), the reply must say: "I don't have prices for nasi lemak places near you yet. Here are the closest ones:" and show the places without the price filter.
- When the user is far from all places (R2-1), Ask replies: "There are no places near Uttar Badda in MakanMana yet. Want to explore Seri Kembangan?" with a button that sets that area.

**Done when:** the "Basic search" note is gone, answers give reasons, and price questions are answered honestly when prices are missing.

---

## R2-8. More bugs from the full pass (phone 393×852, logged in)

**Home**
- **AI button squashed:** the yellow AI button next to search is still **20×52px**. Give it `w-[52px] h-[52px] flex-none` and the input `flex-1 min-w-0`.
- **Two `<h1>`s:** the page has two ("Let's find halal food nearby" twice, one probably hidden). Keep exactly one per page.
- **Fixed page title:** the browser title is "MakanMana · Halal food in Seri Kembangan". Use "MakanMana · Halal food near you".
- **"Show Seri Kembangan" wipes the user's GPS location:** it clears it (`makanmana.location` becomes null). It must save the area as a manual location (`setManual`) and keep the GPS one in "recent areas", so the user can switch back without asking for permission again.
- **The unverified switch is remembered:** it's saved in `localStorage` (`makanmana.showUnverified`), so once someone turns it on, every later visit shows non-halal places. Keep it in component state only, off on every visit (R2-5).
- **"Under RM10" doesn't filter:** it returns all 45 places, because no prices exist. When prices are missing, places with an unknown price must be **excluded**, and the empty state must say "No prices recorded yet for places near you. Prices are added from menus and reviews."
- **Empty states for Top rated and Malay:** both return **0** (there are no reviews, and no verified Malay places, only chains). The empty state needs a reason per filter: "No reviews yet. Be the first to review a place." / "No checked Malay places here yet. Show unverified, or add one."
- **Mixed-up cuisine labels:** Subway, Pizza Hut and Burger King are "Western", while McDonald's, KFC and Texas Chicken are "Fast food". Pick one rule: burger, fried-chicken and pizza chains are "Fast food".
- **Dish search does nothing:** searching "burger" finds only Burger King, because no menu items exist yet (see the menu seeding in R2-6). After seeding, it should also find McDonald's, KFC and Texas Chicken.
- **Switch too small:** the "Show unverified places" control is a 13×13px checkbox. Make it a proper 44px-tall row with a toggle switch.

**Place page**
- **Heart gives no feedback:** saving works (the place appears in Saved), but the heart doesn't change straight away, it's never filled (`fill="none"` even when saved) and no toast shows. Update it optimistically: fill the heart `#E5484D` at once, show the toast "Saved to Saved · Change list", and roll back on error.
- **"See on map" hidden on phone:** it's hidden on phone, and the Get directions sheet hides it under the bottom nav (R2-3).

**Write a review / Report**
- **Bottom nav still visible:** it shows on `/places/[id]/review` and `/places/[id]/report`. Hide it (R2-3).
- **Review page heading:** there's no "How was the food?" heading above the stars. Add it.
- **Background over the form:** the dashed background wave runs across the Report note field. Keep decorations away from the form.

**Profile**
- **No bottom nav on Profile:** it's a main tab and needs one. Check the hide/show rule: show the nav on `/`, `/map`, `/ask`, `/saved` and `/profile` (and their non-detail subpages), and hide it on detail pages and forms.
- **Missing items:** **Edit profile**, **My reviews** and **My contributions** are missing (T12 in FIX-PROMPT.md).
- **Language only half works:** it says "English / Malay" but only changes the AI's reply language; the app's text stays English. Either translate the UI or rename the row "AI reply language".

**Add a place** (unchanged from before; do T12 in FIX-PROMPT.md)
- **Pin ignores the user:** it still starts at **3.03333, 101.71667** (Seri Kembangan), not the user's location.
- **Old status options:** it still has the separate "I believe it is JAKIM certified" checkbox and the **"Not halal"** option. Remove both and use one status group.
- **No photo uploads:** there's no logo/signboard upload, no food photos and no dishes.
- **Validation in one line:** it's a single message ("Please fill in the name and cuisine."). Show the error under each field instead, scroll to the first error and focus it.

**Map**
- **Map ignores the Home filters:** it shows **all 114 places, including unverified ones** (for example "油池佬", Unverified), even when the switch is off on Home. Use the same verified-only default and the same switch (a toggle in the map's filter sheet).
- **No clustering:** 0 clusters, so overlapping pins can't be tapped. Add markercluster with spiderfy.
- **All pins unlabelled:** 114 pins have no accessible label. Give each one `alt` or `aria-label` = place name + halal status, and make it keyboard focusable.
- **Card cut off at the bottom:** **"View place" is cut off** behind the bottom nav, and the card shows its own scrollbar. Keep the card above the nav (R2-4), remove the inner scrollbar, and move View place up next to the name (as a "View" chip).
- **No Grab button:** the card still has no Grab button.
- **Good: the URL syncs.** Tapping a pin updates the URL to `/map?place=66`. Keep this.

**Ask**
- **Model still not connected:** every reply shows **"Basic search"** (R2-7).
- **Filters stick between searches:** after "JAKIM burger near me", the next new question "nak makan nasi kandar murah" kept the **JAKIM** filter the user never asked for. A new search must start fresh; only real follow-ups ("which one…", "anything cheaper", "the second one") reuse the last filters.
- **Malay answered in English:** "nak makan nasi kandar murah" got an English reply. Reply in the language the user wrote in.
- **Follow-ups seen as off-topic:** "which one is closest?" got "I can only help find halal food in MakanMana." Follow-ups about the previous results must be understood (with the basic parser too: words like which, closest, nearest, cheapest, first, second, yang mana, paling dekat, paling murah).
- **No explanation of distance:** when the user is far from every place (Dhaka here), answers just say "No JAKIM-checked places match". They should explain that there are no places near {area} yet, and offer Explore Seri Kembangan (R2-1).
- **Slow replies:** answers take about 8 to 10 seconds. Show the typing dots right away, and add a 15-second timeout with Retry.

**Login and Sign up** (tested logged out)

What works:
- the bowl logo
- plates kept inside the top card
- the show-password eye on Login
- inline error text under the fields
- correct `autocomplete` values
- `/saved` redirecting to `/login?next=/saved`
- logging out

Fix:
- **Two error messages at once:** with a bad email, the app shows its own error *and* the browser's popup ("Please include an '@'…"). Add `noValidate` to the `<form>` so only the app's messages show.
- **Login password message:** an empty password on **Login** says "Password must be at least 8 characters". Login should say "Enter your password". The 8-character rule is for Sign up only.
- **Sign up confirm password:**
  - It has no show/hide eye. Add one, or one eye that controls both password fields.
  - An empty Confirm password gives no error. Add "Please confirm your password", and "Passwords don't match" when they differ.
- **Form outside the card:** the white card holds only the logo area, and the form floats below it on the background. The back button also sits outside, above the card. Put the back button, logo, tabs and the whole form **inside one card**, as in Login.dc.html and Signup.dc.html.
- **Background over the fields:** the moving dots and dashed wave pass **over the input lines** (a dot on the Name and Password lines, the wave across Confirm password). On Login and Sign up, render decorations only outside the card area, or turn them off.
- **Generic icons:** the floating icons are generic line icons (fork and knife, flame), not food. Use the FoodImage or PlateArt plates.
- **Small tap targets:** the tabs are 32px tall, and "Create an account" / "Browse without logging in" are 17 to 19px tall. Make all of them at least 44px tall (padding).
- **Button below the fold:** on Sign up at 393×852, **Create account** sits at the very bottom edge. Tighten the top card (about 180px) so the button is visible without scrolling, or keep it sticky at the bottom.
- **No reason shown after redirect:** after a redirect (for example `?next=/saved`), Login doesn't say why. Show a soft yellow note at the top, such as "Log in to see your saved places", "Log in to write a review" or "Log in to add a place".
- **Log out is slow and silent:** it takes 3 to 5 seconds with no feedback. Show a spinner on the button and the toast "Logged out", and send the user Home.
- **Signed-in users on Login or Sign up:** they should go straight to Home or `next`, which they currently do. Keep that.

**Site-wide**
- **No favicon:** `/favicon.ico` returns 404. Add the bowl logo as the favicon, `apple-touch-icon` and the manifest icons.
- **Wrong 404 status:** an unknown place (`/places/999999`) shows a not-found page but returns **HTTP 200**. Call `notFound()` so it returns 404.

## R2-8b. Desktop (tested at 1249×863, logged in)

Desktop is the phone layout stretched wide. The design's Web frame (`design/Web.dc.html`, 1280 fluid) is a real two-column app with a live map. Fix the items below. Rule for every page: **content max width 1200px, centred, 32px side padding**. Forms and reading pages use a narrower column (see D6).

### D1. Home: the right panel must be a real map, not a grey box
The right column shows a grey placeholder with a pin icon. There is no Leaflet map on Home at all.

- Render the same map component as `/map` inside the sticky right column (`lg:` and up). Props: `places` = the list on the left, `center` = user location, `interactive`, `compact`.
- Hovering a card on the left highlights its pin (bigger, accent ring). Clicking a pin scrolls the card into view and outlines it.
- "Open full map" button in the panel's top right → `/map` with the same filters in the URL.
- Load it client-only so it doesn't break the server render:

```tsx
// app/(app)/page.tsx (desktop part)
const MiniMap = dynamic(() => import('@/components/map/PlacesMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-3xl" />,
});

<div className="lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-8 max-w-[1200px] mx-auto px-4 lg:px-8">
  <section>{/* hero, chips, list */}</section>
  <aside className="hidden lg:block">
    <div className="sticky top-[88px] h-[calc(100vh-112px)] rounded-3xl overflow-hidden border border-border bg-surface shadow-sm">
      <MiniMap
        places={places}
        center={loc}
        highlightId={hoverId}
        onPinClick={(id) => document.getElementById(`place-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        compact
      />
      <Link href={`/map?${qs}`} className="absolute top-3 right-3 z-[500] rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow">
        Open full map
      </Link>
    </div>
  </aside>
</div>
```
- `PlacesMap` must accept `highlightId` and call `marker.setZIndexOffset(1000)` + swap to the highlighted icon. When `places` changes, `fitBounds` to them (padding 40) unless the user has moved the map.

### D2. Home: hero and cards
- The hero has no food plates. Add the floating `PlateArt` plates (nasi, mee, roti, satay) on the hero's right like the design, `hidden md:block`, with the slow float animation. Respect `prefers-reduced-motion`.
- Two `<h1>`s on the page. Keep one (the hero greeting). The section titles are `<h2>`.
- Desktop cards are tall vertical tiles with a generic icon and no price. Use the design's horizontal **row card** on desktop: 96×96 `FoodImage` (photo → `PlateArt` fallback) with the `PlaceAvatar` logo overlapping its corner, then name, badge, cuisine · price range · distance, rating, open status. Two cards per row at `xl:`, one per row at `lg:`.
- Remove the "Not halal" entry from the legend. It has no place in a halal-only app.
- The "MakanMana covers Seri Kembangan for now" banner and the 2,604 km distances are R2-1. Same fix on desktop.

### D3. Place page
- The right mini map is a placeholder. Use `PlacesMap` with one place, `zoom 16`, not draggable on scroll (`scrollWheelZoom: false`), with a "View on full map" link to `/map?place={id}`.
- "Getting there" is missing **Grab**. Show 3 buttons: Google Maps, Waze, Grab (plus Copy address). Use the deep links from R2-3.
- "0.6 km away" is wrong for a user in Dhaka. The distance must come from the same `useUserLocation()` value as Home, not from a default point. When over 100 km, show "Far from you" instead of a number.
- The cuisine chip shows `western` in lowercase. Use the `cuisineLabel()` map (R2-8) everywhere.
- The proof card says "Certificate photo checked by admin" next to the JAKIM portal source. Show only the line that matches `halal_source` (T4).
- The yellow header band runs the full 1249px while the content is 1200px. Put the band inside the same `max-w-[1200px]` container with `rounded-b-3xl`, or keep it full-bleed but make sure the content inside it lines up with the columns below.

### D4. Map page (`/map?place=77` from "See on map")
The card opens, but:
- **Zoom is 15 and no pin is highlighted.** `selectPlace()` must `setView([lat,lng], 17)` and swap that marker to the selected icon (bigger, ink ring). After clustering is added, use `clusterGroup.zoomToShowLayer(marker, () => highlight(marker))` so the pin isn't hidden inside a cluster.
- **Card position.** It sits at bottom-right (bottom edge 847px of 863px), half touching the edge. On desktop, show the selected place as a **panel at the top of the left list column** (replacing the list until closed), or as a floating card `top: 24px; right: 24px; width: 380px`. Never at the bottom edge.
- **Card content.** Add the 3 stat tiles (distance, walk or drive time, rating) and the 3 direction buttons (Google Maps, Waze, Grab), same as the phone card in R2-4.
- **List ignores the halal filter.** "Places in view · 51" includes "Delish Food Village – Unverified". The list must use the same filtered set as the pins (verified only unless the switch is on).
- **Truncated names** ("Pizza Hut – The Mi…"). The list column is wide enough. Allow 2 lines: `line-clamp-2` instead of `truncate`.
- **Pins** still show the "44" glyph and there is no clustering. Same fix as R2-8 (`pinIcon`, `clusterIcon`, `leaflet.markercluster`).
- Left list column: fixed `w-[380px]`, scrolls on its own; the map fills the rest; the page itself does not scroll.

```tsx
// app/(app)/map/page.tsx (desktop layout)
<div className="lg:grid lg:grid-cols-[380px_minmax(0,1fr)] h-[calc(100dvh-64px)]">
  <aside className="hidden lg:flex flex-col border-r border-border bg-surface overflow-hidden">
    {selected
      ? <PlaceMapCard place={selected} onClose={() => selectPlace(null)} variant="panel" />
      : <PlacesInView places={visible} onPick={selectPlace} hoverId={hoverId} />}
  </aside>
  <div className="relative">
    <PlacesMap ... />
  </div>
</div>
```

### D5. Ask AI
- The chat column is fine at 760px, but the empty space either side is wasted. At `xl:` add a right panel (320px) that shows the place cards from the latest answer as a list with a mini map, so the user can compare without scrolling the chat.
- Every reply still says "Basic search" and no place cards appear under replies. This is R2-7 (AI not connected) and T10 (cards). Fix those first; then the panel has data.
- "which one is closest?" got "I can only help find halal food". Follow-ups must use the previous result set (R2-8).

### D6. Forms and simple pages stretch to 1200px
Add place, Write a review, Report wrong info and Profile stretch every input and row across the full width. A 1,150px text field is hard to use.

- Wrap these pages in `max-w-[640px] mx-auto` (Profile: `max-w-[720px]`).
- **Add place** on `lg:` becomes 2 columns inside `max-w-[1040px]`: form on the left, the pin-drop map on the right (sticky). Name, Address full width; Cuisine and Price side by side (already); halal status as the radio cards.
- **Review**: stars 40px, centred, with the label ("Great!") under them. The form is the 640px column.
- **Report**: the reason options become radio cards with a visible selected state (accent border + filled dot).
- **Profile**: the stat labels are lowercase ("reviews", "places added", "saved"). Use "Reviews", "Places added", "Saved". The stat tiles stay in one row.
- **Saved**: the empty state card stretches 1150px. Keep it 480px wide and centred. When there are places, use a 3-column card grid at `lg:`.

```tsx
// components/PageShell.tsx
export function PageShell({ width = 'form', children }: { width?: 'form' | 'wide' | 'full'; children: React.ReactNode }) {
  const w = width === 'form' ? 'max-w-[640px]' : width === 'wide' ? 'max-w-[1040px]' : 'max-w-[1200px]';
  return <main className={`${w} mx-auto w-full px-4 lg:px-8 pb-24 lg:pb-12`}>{children}</main>;
}
```

### D7. Top bar
- The location pill shows the Bengali label "উত্তর বাড্ডা". Fixed by `accept-language=en` (R2-1).
- Show the user's name in a menu on the avatar (Profile, Saved lists, Admin for admins only, Log out). Today the avatar only links to Profile.
- The active tab pill is good. Add `aria-current="page"` to it.

## R2-9. Re-check list (must pass at 393×852, 1032×1376 and 1280×800)

- [ ] Far location → Home shows "No halal places near {area} yet" + Explore Seri Kembangan. No distance over 100 km anywhere.
- [ ] Explore Seri Kembangan saves a manual area and keeps the GPS location in recents.
- [ ] After choosing an area, Home, Place, Map and Ask show identical distances from that point.
- [ ] The area name is in English or Malay, not the browser's language.
- [ ] The map opens on the user or chosen area, shows the blue dot, the locate button works, pins cluster, and unverified pins are hidden by default.
- [ ] The bottom nav shows on Home, Map, Ask, Saved and Profile, and is hidden on Place, Review, Report, Add, Login and Sign up.
- [ ] Get directions shows See on map, Google Maps, Waze, Grab and Copy address, all tappable.
- [ ] See on map → the map opens on that restaurant with its card already open. The card is fully visible above the nav, with stats and 3 direction buttons.
- [ ] Fresh visit = verified places only. The unverified switch is not remembered. No pork, beer or bak kut teh places anywhere.
- [ ] Filters: Under RM10 excludes unknown prices. Every empty result explains why.
- [ ] The heart fills instantly and a toast confirms the save.
- [ ] Pizza Hut: correct proof line, logo, menu with prices.
- [ ] Ask: `mode: 'ai'`, a new search doesn't inherit old filters, follow-ups work, Malay questions get Malay answers, and far users are told why.
- [ ] Login and Sign up: one card holding everything, no double error popups, the right password messages, an eye on both password fields, no decorations over the fields, a reason note after a redirect, 44px tap targets
- [ ] Add place: the pin starts at the user's location, one status group with no "Not halal", photo uploads, errors shown per field.
- [ ] Desktop Home: a real map on the right, card hover highlights its pin, hero plates, row cards with photo + logo + price, no "Not halal" legend.
- [ ] Desktop Place: real mini map, Google Maps + Waze + Grab, distance from the user's own location, one proof line.
- [ ] Desktop Map: See on map zooms to 17 with the pin highlighted, the card is fully in view with stats and 3 buttons, the list hides unverified places, names wrap to 2 lines.
- [ ] Desktop forms (Add, Review, Report, Profile, Saved) are no wider than 640–720px, or 2 columns for Add place.
- [ ] Favicon present. Unknown pages return 404. Only one `<h1>` per page. No console errors.

Deploy, then add a "Round 2" section to `FIXES.md` with each item's status.
