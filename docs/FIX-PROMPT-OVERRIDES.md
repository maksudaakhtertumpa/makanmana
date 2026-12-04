# Overrides for docs/FIX-PROMPT.md (read this FIRST, it wins over FIX-PROMPT.md)

Follow docs/FIX-PROMPT.md fully (Part A, Part B, T1–T15) EXCEPT the changes below.
Each override names the section it changes. Anything not listed here: do exactly as FIX-PROMPT.md says.

## O1. Database: reuse existing columns (B5, T1, T4, T8)
The app already stores halal evidence in `status_source`, `status_note`, `checked_at`, `cert_expiry` (51 JAKIM places imported). Do NOT add `halal_source`, `jakim_ref`, `cert_valid_until`.
- Map `status_source`: portal → jakim_portal, certificate → cert_photo, owner → owner, sign → sign ("Halal sign seen in shop"), user → user.
- `jakim_ref`: read the portal number from `status_note` when present (e.g. "(3010152)").
- `cert_valid_until` = `cert_expiry`.
Add only what is new: `logo_url`, `cover_url`, `brand`, `price_min`, `price_max`, `avg_rating`, `review_count`, `has_surau`, `under_review`, tables `menu_items`, `place_photos`, `saved_lists` (if missing), indexes. Keep `opening_hours`; add `hours_json` only if you also convert existing `opening_hours` into it (keep the old column).

## O2. Location (T2, T3)
Our data covers Seri Kembangan only, and anyone (judges) may open the link from anywhere.
- Do NOT remove "Seri Kembangan". Default location = Seri Kembangan centre (3.03333, 101.71667), label "Seri Kembangan".
- Do NOT block lists behind LocationGate. Show the lists from the default point, with the LocationPill so users can change it (GPS, type an area with Nominatim, recent areas, pick on map).
- Show the LocationGate card as a non-blocking banner on first visit only ("Find halal food near you" + Use my location + Enter my area instead + Not now).
- `/api/places` without lat/lng uses the default point (no 400).
- If the chosen point is more than 15 km from Seri Kembangan: banner "MakanMana covers Seri Kembangan for now" + button "Show Seri Kembangan".
- Location stays in the browser only (localStorage), never in DB or logs. Nominatim: real contact email in User-Agent, cache, max 1 request/second.
- Skip the T3 "Done when" items about Cyberjaya and `grep seri kembangan`.

## O3. Trust (T4)
- Default lists verified only + the "Show unverified places" switch: KEEP as written. Remember the switch in localStorage.
- Keep the "Not halal" status: users can still choose it in Add place (T12). Badge: soft red bg, dark red text, label "Not halal".
- Keep the JAKIM portal proof text exactly as T4 says, with the real dates from `checked_at` and `cert_expiry`.

## O4. Images (B8, T5)
- R2 is NOT enabled. Do not require it. If the R2 binding is missing, upload buttons show "Photo upload coming soon" and everything else works.
- No chain logos (trademarks) and no Admin → Brands upload. PlaceAvatar always uses the letter avatar unless a user-uploaded shop photo exists.
- PlateArt: keep the current Lucide-icon circles if the SVG plates would look worse; if you draw plates, they must match `design/Plate.dc.html` quality.

## O5. Menu (T1 seed, T6)
- Do NOT seed dishes or prices. Never invent a dish or a price.
- Build the menu feature as written (menu_items, Add a dish sheet, pending → admin approve, price range from live menu). Places with no menu show "No menu yet. Know what they serve?" + Add a dish.
- Skip the T6 "Done when" item about seeded places showing dishes.

## O6. Ask AI (T10)
- ILMU only. Remove the Gemini block entirely. Do not add any other provider.
- Use the existing secret `ILMU_API_KEY`, endpoint `https://api.ilmu.ai/v1/chat/completions`, model `ilmu-glm-5.3-flash` (hard-code URL and model; do not require ILMU_API_URL/ILMU_MODEL secrets).
- Keep the existing protections: 10/min and 100/day per IP rate limit, 300-char cap (not 500), no userId in logs, Malay food words + typo tolerance in basicParse.
- `lat/lng` missing → use the default point (no 400).

## O7. Directions (T8, T9)
- Remove Grab everywhere (no reliable outlet link). Directions sheet: Google Maps, Waze, See on map.

## O8. Add place (T12)
- Halal options: JAKIM certified (needs certificate photo OR JAKIM portal link/number), Muslim-owned, Pork-free only, Not halal, Not sure (→ unverified).
- Map pin starts at the user's chosen location (default Seri Kembangan). Keep the 10 km area check on the server.

## O9. Keep what already works
Do not remove: area picker / Show more / Nearby total, quick filters, JAKIM evidence card, security headers + CSP, rate limits, upload MIME whitelist, privacy of logs, admin evidence view, account delete. Do not delete any data.

## O10. Order and safety
- Before T1: `git tag before-fix-prompt` so we can roll back.
- Work T0 (Part B) → T15, commit after each task, deploy after T4, T9a, T10 and at the end.
- Tell me before any step that would drop or rewrite existing data.
- Finish with FIXES.md listing every task as done / partly / not done, and which overrides applied.
