# MakanMana

**Find food you can trust in Seri Kembangan, with a clear reason for every halal label.**

Live app: https://makanmana.makanmana-dev.workers.dev
Built for ILMUcode: Jom Bina (YTL AI Labs) by team **Stack of One**.

## The problem

My roommate is a Muslim international student in Seri Kembangan. When she orders on Grab or foodpanda, or searches Google Maps, most restaurants say nothing about halal status. A search for "halal" can even show places that are clearly not halal. She ends up guessing, or ordering from the same few places every day.

## What MakanMana does

Every place shows a halal label **and the reason behind it**:

| Label | What it means | Where it comes from |
|---|---|---|
| JAKIM certified | Halal certificate checked | JAKIM Halal Portal (with check date and certificate expiry) or certificate seen in the shop |
| Muslim-owned | Owner is Muslim, not certified | Owner told us |
| Pork-free only | No pork; alcohol may be served | Checked by a user |
| Unverified | Not checked yet | Shown only when the user turns it on, with a warning |

Features:
- **Home**: checked places first, filters (open now, under RM10, JAKIM only, top rated), cuisine chips, area picker.
- **Place page**: halal evidence card (source, date checked, certificate valid until), directions (Google Maps, Waze), reviews, report wrong info.
- **Map**: all places on OpenStreetMap; "See on map" opens the exact restaurant.
- **Ask MakanMana**: ask in English or Malay ("nasi lemak murah dekat sini"). Answers come only from places in the app, never invented.
- **Add a place**: users can add places; a JAKIM claim needs a certificate photo or portal link; an admin checks every new place.
- **Saved lists, reviews, reports, admin review queue.**

## Data (as of 4 Dec 2026)

- About 114 places in Seri Kembangan, Serdang, Taman Equine, Putra Permai and The Mines.
- About 51 checked one by one on the JAKIM Halal Portal; each shows the check date and certificate expiry.
- Places from OpenStreetMap stay **Unverified** until someone checks them. Nothing is labelled halal without evidence.

## Real user

My roommate used the app on her Android phone. Her feedback led to same-day fixes:
- Searching "Dagging" (Malay "daging", misspelled) failed, so I added Malay food words and typo tolerance.
- The layout broke on her 360px screen, so I fixed it.

## Privacy and safety

- No religious or other sensitive personal data is collected.
- Location stays in the browser only (never stored on the server); users can pick an area instead of GPS.
- Ask AI is rate-limited (10 per minute, 100 per day per IP) and search logs store no user ID.
- Security headers (CSP, X-Frame-Options), upload type checks, admin-only APIs.

## Built with

- **ILMUcode**: all app code was written with ILMUcode (ilmu-glm-5.3).
- **ILMU API** (`ilmu-glm-5.3-flash`): powers Ask MakanMana.
- Next.js (App Router, TypeScript), Tailwind CSS v4, Cloudflare Workers (OpenNext), D1, Better Auth, Leaflet.

Other tools and sources (credited):
- **JAKIM Halal Portal** (halal.gov.my): halal certificate checks.
- **OpenStreetMap**: place candidates and map tiles, © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/).

## Limits

- Covers Seri Kembangan only for now.
- Most independent restaurants are still Unverified; labels improve as users add evidence.
- Halal status can change. Always check the certificate in the shop when unsure.

## Run it yourself

```bash
npm install
npx wrangler secret put ILMU_API_KEY   # your own key; never commit it
npm run dev                            # local
npm run deploy                         # Cloudflare Workers
```

Database: `npx wrangler d1 migrations apply makanmana-db --remote`.
Import checked places: `node scripts/import-places.mjs --file data/<file>.csv --remote`.
