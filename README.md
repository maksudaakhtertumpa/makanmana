# MakanMana

Halal food finder for **Seri Kembangan, Selangor** (centre 3.03333, 101.71667, radius 3 km).

- **Live:** https://makanmana.makanmana-dev.workers.dev
- **Dev smoke-test page:** https://makanmana.makanmana-dev.workers.dev/dev (D1 places list + Better Auth sign up / log in)

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4 on Cloudflare Workers (OpenNext adapter),
Cloudflare D1 (database), Better Auth (email + password only). The AI search (Ask MakanMana)
will use the ILMU model API, or the Gemini API as fallback; the key is a Cloudflare secret.

## Layout

- `migrations/` — D1 migrations: app schema, 5 seed places, Better Auth tables
- `src/lib/auth.ts` — Better Auth instance (per-request, D1 binding from `getCloudflareContext()`)
- `src/app/dev/` — temporary smoke-test page (removed when real screens land)
- `wrangler.jsonc` — worker + D1 binding config

## Secrets

`BETTER_AUTH_SECRET` is stored as a Cloudflare Worker secret and in local `.dev.vars`
(gitignored). The AI API key will be added the same way. Never commit secrets.

## Commands

- `npm run dev` — local dev
- `npm run preview` — build and run in the real Workers runtime locally
- `npm run deploy` — build and deploy to workers.dev
- `npx wrangler d1 migrations apply makanmana-db --remote` — apply migrations
