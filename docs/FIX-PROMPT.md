# MakanMana: complete fix prompt for ILMUcode

You are fixing an existing app. Live: https://makanmana.makanmana-dev.workers.dev
Stack: Next.js (App Router, TypeScript), Tailwind, Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`), D1 (database), R2 (photos), Better Auth (email + password), Leaflet + OpenStreetMap.

Source of truth:
- `docs/build-plan.md`: features, colours, type, components, motion.
- `design/*.dc.html`: the approved screens. Open them as text and copy the exact sizes, colours, radii and shadows from the inline styles. Home = `Main.dc.html`, Map = `Search.dc.html`, Place = `Place.dc.html`, Ask = `Ask.dc.html`, Laptop = `Web.dc.html`, plus `Login`, `Signup`, `Review`, `Report`, `Saved`, `Profile`, `AddPlace`, `Admin` and `Plate` (food plate art).

---

## PART A. Working rules (read first)

1. Work **in the task order** below (T0 → T16). Each task has **Problem → Find → Do → Done when**.
2. **Find** gives on-screen text or names. Search the codebase for it to find the right file. Edit existing files; don't create duplicates. If a file path in this prompt doesn't match the project, put the code where the project keeps similar code and update the imports.
3. The code in this prompt is a **starting point**. Adapt names to the project: the D1 binding (shown here as `env.DB`), the R2 binding (`env.BUCKET`), the Better Auth instance (`auth`), the table and column names. Keep the behaviour exactly as described.
4. After every task:
   - Run `npm run build` and `npm run preview`.
   - Check the **Done when** items at **390×844** (phone), **834×1112** and **1032×1376** (iPad portrait and landscape) and **1280×800** (laptop).
   - Commit: `fix(T#): short message`.
5. No paid APIs. All keys go in Cloudflare secrets (`wrangler secret put`), never in code.
6. Don't remove working features (review stars with labels, report reasons, profile, saved, add place, the admin block).
7. At the end, create `FIXES.md` with each task, its status (done / partly / not done) and notes.

---

## PART B. Foundation code (T0: do this first, everything else uses it)

### B1. Design tokens: `tailwind.config.ts` (extend)

```ts
theme: {
  extend: {
    colors: {
      bg: '#FCFAF8', surface: '#FFFFFF', ink: '#140F1F', muted: '#6B6577', 'muted-2': '#8A8494',
      line: '#F0ECE6', map: '#F2EEE6', you: '#3B82F6', danger: '#B42318', fav: '#E5484D',
      accent: { DEFAULT: '#FEDB71', dark: '#E0A800', light: '#FFF3CC' },
      jakim: { bg: '#E3F4E6', fg: '#1F6B3A' }, muslim: { bg: '#E8EEFC', fg: '#2F4A9A' },
      porkfree: { bg: '#FFF1D6', fg: '#8A5A00' }, unverified: { bg: '#F1EFEC', fg: '#5D5866' },
    },
    fontFamily: { sans: ['var(--font-poppins)', 'Poppins', 'system-ui', 'sans-serif'] },
    borderRadius: { card: '24px', btn: '18px', input: '16px', chip: '14px' },
    boxShadow: {
      card: '0 8px 24px rgba(20,15,31,.06)', soft: '0 4px 14px rgba(20,15,31,.05)',
      glow: '0 8px 20px rgba(224,168,0,.3)', pop: '0 12px 32px rgba(20,15,31,.12)',
    },
    screens: { tab: '640px', lap: '1024px' },
    keyframes: {
      up: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
      float: { '0%,100%': { transform: 'translateY(0) rotate(0)' }, '50%': { transform: 'translateY(-8px) rotate(4deg)' } },
      shimmer: { '100%': { transform: 'translateX(100%)' } },
      pulseDot: { '0%': { transform: 'scale(1)', opacity: '.5' }, '100%': { transform: 'scale(2.6)', opacity: '0' } },
      bounceDot: { '0%,80%,100%': { transform: 'translateY(0)', opacity: '.4' }, '40%': { transform: 'translateY(-5px)', opacity: '1' } },
    },
    animation: {
      up: 'up .5s ease-out both', float: 'float 6s ease-in-out infinite',
      shimmer: 'shimmer 1.4s infinite', pulseDot: 'pulseDot 1.8s ease-out infinite', bounceDot: 'bounceDot 1.2s infinite',
    },
  },
},
```

Load Poppins with `next/font/google` (weights 400, 500, 600, 700) in `app/layout.tsx` and set `variable: '--font-poppins'`.

### B2. `app/globals.css` additions

```css
html,body{background:#FCFAF8;color:#140F1F}
body{overflow-x:hidden}
:focus-visible{outline:3px solid #E0A800;outline-offset:2px;border-radius:12px}

/* no grey scrollbars on horizontal rows, anywhere */
.scroll-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:20px;
  scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
.scroll-row::-webkit-scrollbar{display:none}
.scroll-row>*{flex:none;scroll-snap-align:start}

/* moving background stays BEHIND content and never takes taps */
.bg-deco{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}

/* phone pages leave room for the bottom nav */
.has-bottom-nav{padding-bottom:calc(96px + env(safe-area-inset-bottom))}

@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
```

Make sure the existing animated background component uses `.bg-deco`, never draws over cards or inputs, and keeps its shapes away from form areas (lower opacity, about 0.25, on Login, Sign up, Review, Report and Add).

### B3. Server helpers: `lib/server.ts`

```ts
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { auth } from '@/lib/auth'; // the project's Better Auth instance

export async function env() { return (await getCloudflareContext({ async: true })).env as any; }

export async function getUser(req: Request) {
  const s = await auth.api.getSession({ headers: req.headers });
  return s?.user ?? null; // { id, name, email, role? }
}
export async function requireUser(req: Request) {
  const u = await getUser(req);
  if (!u) throw new Response(JSON.stringify({ error: 'login_required' }), { status: 401 });
  return u;
}
export async function requireAdmin(req: Request) {
  const u = await requireUser(req);
  const { DB } = await env();
  const row = await DB.prepare('SELECT role FROM users WHERE id = ?').bind(u.id).first<{ role: string }>();
  if (row?.role !== 'admin') throw new Response(JSON.stringify({ error: 'forbidden' }), { status: 403 });
  return u;
}
export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

// wrap route handlers so thrown Responses (401/403) are returned
export function handler(fn: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try { return await fn(req, ctx); }
    catch (e) { if (e instanceof Response) return e; console.error(e); return json({ error: 'server_error' }, 500); }
  };
}
```

### B4. Geo helpers: `lib/geo.ts`

```ts
const rad = (d: number) => (d * Math.PI) / 180;
export function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371, dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const walkMin = (k: number) => Math.max(1, Math.round((k * 1000) / 80));
export const driveMin = (k: number) => Math.max(1, Math.round((k / 30) * 60));
export const fmtKm = (k: number) => (k < 1 ? `${Math.round(k * 1000)} m` : `${k.toFixed(1)} km`);
export function bbox(lat: number, lng: number, radiusKm: number) {
  const dLat = radiusKm / 111, dLng = radiusKm / (111 * Math.cos(rad(lat)));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}
export const cap = (s?: string | null) => (s ? s.replace(/\b\w/g, (c) => c.toUpperCase()) : '');
```

### B5. Opening hours: `lib/hours.ts` (also fixes the hydration error)

Store hours as JSON: `{"mon":[["10:00","22:00"]],"tue":[...], ...}` or `null` when unknown.

```ts
const DAYS = ['sun','mon','tue','wed','thu','fri','sat'] as const;
export function openStatus(hoursJson: string | null, now = new Date()) {
  if (!hoursJson) return null; // unknown -> show NOTHING
  const h = JSON.parse(hoursJson) as Record<string, [string, string][]>;
  const my = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kuala_Lumpur' }));
  const day = DAYS[my.getDay()], mins = my.getHours() * 60 + my.getMinutes();
  const toM = (t: string) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  for (const [o, c] of h[day] ?? []) {
    const om = toM(o), cm = toM(c) <= om ? toM(c) + 1440 : toM(c);
    if (mins >= om && mins < cm) return { open: true, label: `Open till ${fmt(c)}` };
  }
  return { open: false, label: 'Closed now' };
}
const fmt = (t: string) => { const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`; };
```

**Hydration fix:** React error #418 shows on Home right now, because the server and browser render different text (time-based "Open now" and distances).
- Compute `openStatus` and distances **only on the client**, inside `useEffect` or a client component after mount. Until then, render a neutral placeholder (an empty span with a fixed width).
- Never put `Date.now()`, `new Date()` or `Math.random()` in server-rendered text.
- Check the console shows no #418 on any page.

### B6. Location: `hooks/useUserLocation.tsx` (context provider, per user, no fixed area)

```tsx
'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
export type Loc = { lat: number; lng: number; label: string; source: 'gps' | 'manual'; at: number };
type Status = 'idle' | 'asking' | 'granted' | 'denied' | 'error';
const Ctx = createContext<any>(null);
const KEY = 'mm_loc', RECENT = 'mm_recent_areas';
const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [loc, setLoc] = useState<Loc | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = read(KEY) as Loc | null;
    if (saved && (saved.source === 'manual' || Date.now() - saved.at < 30 * 60_000)) setLoc(saved);
    setReady(true);
  }, []);

  const save = (l: Loc) => {
    setLoc(l); write(KEY, l);
    const r = (read(RECENT) || []).filter((x: Loc) => x.label !== l.label);
    write(RECENT, [l, ...r].slice(0, 3));
  };

  const requestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) { setStatus('error'); return; }
    setStatus('asking');
    navigator.geolocation.getCurrentPosition(async (p) => {
      const { latitude: lat, longitude: lng } = p.coords;
      let label = 'Near you';
      try { label = (await (await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`)).json()).label || label; } catch {}
      save({ lat, lng, label, source: 'gps', at: Date.now() }); setStatus('granted');
    }, (e) => setStatus(e.code === 1 ? 'denied' : 'error'),
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }, []);

  const setManual = (lat: number, lng: number, label: string) => save({ lat, lng, label, source: 'manual', at: Date.now() });
  return <Ctx.Provider value={{ loc, status, ready, requestLocation, setManual, recent: () => read(RECENT) || [] }}>{children}</Ctx.Provider>;
}
export const useUserLocation = () => useContext(Ctx);
```

Wrap the app in `<LocationProvider>` in `app/layout.tsx`.

### B7. Geocoding routes (free, OpenStreetMap Nominatim, cached)

`app/api/geo/reverse/route.ts`:

```ts
import { handler, json } from '@/lib/server';
export const GET = handler(async (req) => {
  const u = new URL(req.url); const lat = Number(u.searchParams.get('lat')), lng = Number(u.searchParams.get('lng'));
  if (!isFinite(lat) || !isFinite(lng)) return json({ error: 'bad_coords' }, 400);
  const key = `https://geo.cache/rev/${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cache = (caches as any).default; const hit = await cache.match(key); if (hit) return hit;
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${lat}&lon=${lng}`,
    { headers: { 'User-Agent': 'MakanMana/1.0 (contact: CHANGE_ME@email.com)', 'Accept-Language': 'en' } });
  const d: any = r.ok ? await r.json() : {};
  const a = d.address || {};
  const res = json({ label: a.suburb || a.neighbourhood || a.town || a.city || a.state || 'Near you' });
  res.headers.set('Cache-Control', 'public, max-age=86400'); await cache.put(key, res.clone()); return res;
});
```

`app/api/geo/search/route.ts`: the same pattern with
`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=my&limit=5&q=${encodeURIComponent(q)}`,
returning `[{ label: display_name.split(',').slice(0,2).join(','), lat, lng }]`. Require `q.length >= 3`. Debounce 400 ms on the client.

### B8. Shared UI components (`components/ui/*`)

**`Badge.tsx`** (halal badge, always with text):

```tsx
const MAP = {
  jakim: ['bg-jakim-bg text-jakim-fg', 'JAKIM certified'], muslim_owned: ['bg-muslim-bg text-muslim-fg', 'Muslim-owned'],
  pork_free: ['bg-porkfree-bg text-porkfree-fg', 'Pork-free only'], unverified: ['bg-unverified-bg text-unverified-fg', 'Unverified'],
} as const;
export function HalalBadge({ status, size = 'sm' }: { status: keyof typeof MAP; size?: 'sm' | 'md' }) {
  const [cls, label] = MAP[status] ?? MAP.unverified;
  return <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${cls} ${size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'}`}>
    {status === 'jakim' && <ShieldCheck className="w-3 h-3" aria-hidden />}{label}</span>;
}
```

**`PlateArt.tsx`**: copy the SVG plates from `design/Plate.dc.html` (nasi, mee, roti, satay). Add 6 more in the same style (white plate, `#F8F4EE` rim, simple flat food shapes): `western` (burger + fries), `chinese` (bowl + chopsticks), `indian` (thali with small bowls), `cafe` (cup + cake slice), `seafood` (fish + lime), `arabic` (rice platter + chicken).

```ts
export const plateFor = (cuisine?: string) => {
  const c = (cuisine || '').toLowerCase();
  if (/malay|nasi/.test(c)) return 'nasi'; if (/mamak|roti/.test(c)) return 'roti';
  if (/chinese/.test(c)) return 'chinese'; if (/indian/.test(c)) return 'indian';
  if (/western|fast|burger|pizza/.test(c)) return 'western'; if (/cafe|dessert|bakery/.test(c)) return 'cafe';
  if (/sea|fish/.test(c)) return 'seafood'; if (/arab|middle|yemen/.test(c)) return 'arabic';
  if (/satay|grill/.test(c)) return 'satay'; return 'mee';
};
```

**`FoodImage.tsx`** (round food photo with plate fallback):

```tsx
export function FoodImage({ src, cuisine, size, className = '' }: { src?: string | null; cuisine?: string; size: number; className?: string }) {
  const [err, setErr] = useState(false);
  return (
    <div className={`rounded-full bg-surface shadow-card ring-4 ring-white overflow-hidden flex-none ${className}`} style={{ width: size, height: size }}>
      {src && !err
        ? <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setErr(true)} className="w-full h-full object-cover" />
        : <PlateArt kind={plateFor(cuisine)} size={size} />}
    </div>
  );
}
```

**`PlaceAvatar.tsx`** (restaurant logo with letter-avatar fallback):

```tsx
const SOFT = ['#FFF3CC', '#FFE6DC', '#DFF3E6', '#ECE6FA', '#DCEEFF'];
export function PlaceAvatar({ logo, name, size = 40 }: { logo?: string | null; name: string; size?: number }) {
  const [err, setErr] = useState(false);
  const letters = name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '•';
  const bg = SOFT[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % SOFT.length];
  return (
    <div className="rounded-full bg-white shadow-soft ring-2 ring-white grid place-items-center overflow-hidden flex-none" style={{ width: size, height: size, background: logo && !err ? '#fff' : bg }}>
      {logo && !err ? <img src={logo} alt={`${name} logo`} className="w-full h-full object-contain p-1.5" onError={() => setErr(true)} />
        : <span className="font-semibold text-ink" style={{ fontSize: size * 0.36 }}>{letters}</span>}
    </div>
  );
}
```

**`ScrollRow.tsx`** (one component for every horizontal list, no scrollbar):

```tsx
'use client';
export function ScrollRow({ children, className = '', gap = 12 }: { children: React.ReactNode; className?: string; gap?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [l, setL] = useState(false), [r, setR] = useState(false);
  const update = () => { const el = ref.current; if (!el) return;
    setL(el.scrollLeft > 4); setR(el.scrollLeft + el.clientWidth < el.scrollWidth - 4); };
  useEffect(() => { update(); const el = ref.current!; el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update); ro.observe(el); return () => { el.removeEventListener('scroll', update); ro.disconnect(); }; }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="relative">
      <div ref={ref} className={`scroll-row px-5 tab:px-0 ${className}`} style={{ gap }}>{children}</div>
      {l && <div className="hidden tab:block pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-bg to-transparent" />}
      {r && <div className="hidden tab:block pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-bg to-transparent" />}
      {l && <button aria-label="Scroll left" onClick={() => go(-1)} className="hidden tab:grid place-items-center absolute left-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-soft">‹</button>}
      {r && <button aria-label="Scroll right" onClick={() => go(1)} className="hidden tab:grid place-items-center absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-soft">›</button>}
    </div>
  );
}
```

Use it for: Cuisines chips, quick filters, Popular near you (phone only; grid on tablet and laptop), Popular dishes, the place photo strip and the Ask chips (Ask chips wrap instead; see T10). Delete all other horizontal-scroll CSS that shows a scrollbar.

**`Skeleton.tsx`**: `<div className="relative overflow-hidden bg-[#F1EDE7] rounded-card"><div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" /></div>`. Use it for card placeholders while loading.

**`Toast.tsx`**: a small context. Toasts appear bottom-centre (above the bottom nav on phone) as an ink pill with white text, 2.5 s, `animate-up`. Use it for: "Saved to All", "Thanks! Your review is live", "Report sent. Thank you!", "Welcome, {name}".

**`Sheet.tsx`**: a bottom sheet on phone and a centred modal on tablet and laptop. White, rounded top 28px, grab handle, backdrop `rgba(20,15,31,.35)`, closes on Esc, swipe down or backdrop tap. Trap focus inside.

**`EmptyState.tsx`**: `{ plate, title, text, actions[] }`. A plate illustration (96px, floating), title 16/600, text 13 muted, and up to 2 buttons.

### B9. Navigation per device

**`components/nav/BottomNav.tsx`** (phone only, `tab:hidden`):
- Fixed at the bottom, white, `rounded-t-[28px] shadow-pop`, 78px plus the safe area.
- Items: Home, Map, **Ask AI** (a 60px raised yellow circle with a sparkle icon, `-mt-8`, `border-[5px] border-bg shadow-glow`), Saved, Profile.
- Active item: `text-accent-dark` with a filled icon. Inactive: `#B5B0BC`. Each item has an `aria-label` and a hit area of at least 48px.
- Hide it on: `/places/[id]`, `/places/[id]/review`, `/places/[id]/report`, `/add`, `/login`, `/signup`.

**`components/nav/TopBar.tsx`** (`hidden tab:flex`):
- Logo (the bowl icon in a 40px yellow rounded square + "MakanMana").
- Text links: Home, Map, Ask AI, Saved (and Admin only when `role === 'admin'`). The active link is on `bg-accent-light`.
- On the right: the location pill + the avatar (or a **Log in** yellow button).
- Height 64, white, bottom shadow `shadow-soft`, sticky.

**`components/LocationPill.tsx`**: a pin icon + `loc.label` (or "Set location") + a chevron. Tapping it opens a Sheet with: **Use my current location**, the **Type an area** search (B7), the recent 3 areas, and **Pick on map**.

**`components/Logo.tsx`**: one bowl logo SVG used everywhere (top bar, Login, Sign up, favicon). Remove the letter "M" logo.

---

## PART C. Tasks

### T1. Database migration

**Do:** create `migrations/00XX_fixes.sql`. Adapt it if a column already exists.

```sql
ALTER TABLE places ADD COLUMN logo_url TEXT;
ALTER TABLE places ADD COLUMN cover_url TEXT;
ALTER TABLE places ADD COLUMN brand TEXT;
ALTER TABLE places ADD COLUMN price_min REAL;
ALTER TABLE places ADD COLUMN price_max REAL;
ALTER TABLE places ADD COLUMN avg_rating REAL DEFAULT 0;
ALTER TABLE places ADD COLUMN review_count INTEGER DEFAULT 0;
ALTER TABLE places ADD COLUMN hours_json TEXT;          -- see B5; NULL = unknown
ALTER TABLE places ADD COLUMN halal_source TEXT;        -- 'jakim_portal'|'cert_photo'|'owner'|'user'
ALTER TABLE places ADD COLUMN jakim_ref TEXT;
ALTER TABLE places ADD COLUMN cert_valid_until TEXT;
ALTER TABLE places ADD COLUMN checked_at TEXT;
ALTER TABLE places ADD COLUMN has_surau INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id INTEGER NOT NULL, name TEXT NOT NULL, price REAL,
  photo_url TEXT, is_popular INTEGER DEFAULT 0, status TEXT DEFAULT 'live', created_by TEXT,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS place_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id INTEGER NOT NULL, url TEXT NOT NULL, kind TEXT DEFAULT 'food',
  uploaded_by TEXT, status TEXT DEFAULT 'pending', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS saved_lists (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, name TEXT NOT NULL);
-- favourites: make sure it has (user_id, place_id, list_id) and UNIQUE(user_id, place_id, list_id)

CREATE INDEX IF NOT EXISTS idx_places_latlng ON places(lat, lng);
CREATE INDEX IF NOT EXISTS idx_menu_place ON menu_items(place_id, status);
CREATE INDEX IF NOT EXISTS idx_photos_place ON place_photos(place_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_review_user_place ON reviews(user_id, place_id);
```

**Also:**
- Write `lib/recalc.ts` with `recalcPlace(DB, placeId)`. It recomputes `price_min`/`price_max` (from live menu_items), `avg_rating`/`review_count` (non-hidden reviews) and `cover_url` (the first approved food photo, if `cover_url` is empty). Call it after every review, dish or photo change.
- **Seed:** set `brand` for chains whose names start with KFC, McDonald's, Pizza Hut, Subway, Texas Chicken, Domino's, A&W, Marrybrown, Burger King, Tealive, ZUS, Starbucks. Copy the JAKIM data the app already shows (portal number, valid until, checked date) into `halal_source='jakim_portal'`, `jakim_ref`, `cert_valid_until` and `checked_at`.
- Add 3 to 5 real dishes with real prices for each verified place near campus. If you're unsure of a price, leave it NULL. Never invent one.

**Done when:** migrations apply locally and remotely, and the Pizza Hut row has `brand='pizzahut'` and `halal_source='jakim_portal'`.

### T2. Places API with real location and filters

**Find:** the code that returns the Home lists (search `Nearby ·` and its fetch).
**Do:** `app/api/places/route.ts`:

```ts
import { env, handler, json } from '@/lib/server';
import { km, bbox } from '@/lib/geo';
import { openStatus } from '@/lib/hours';

export const GET = handler(async (req) => {
  const u = new URL(req.url); const q = u.searchParams;
  const lat = Number(q.get('lat')), lng = Number(q.get('lng'));
  if (!isFinite(lat) || !isFinite(lng)) return json({ error: 'location_required' }, 400);
  const radius = Math.min(Number(q.get('radius_km') || 5), 30);
  const halal = q.get('halal') === 'any' ? 'any' : 'verified';
  const cuisine = q.get('cuisine'), text = q.get('q')?.trim(), maxPrice = q.get('max_price');
  const openNow = q.get('open_now') === '1', sort = q.get('sort') || 'distance';
  const limit = Math.min(Number(q.get('limit') || 20), 50), offset = Number(q.get('offset') || 0);
  const b = bbox(lat, lng, radius);

  const where = ['p.status = \'live\'', 'p.lat BETWEEN ? AND ?', 'p.lng BETWEEN ? AND ?'];
  const args: any[] = [b.minLat, b.maxLat, b.minLng, b.maxLng];
  if (halal === 'verified') where.push(`p.halal_status IN ('jakim','muslim_owned','pork_free')`);
  if (cuisine && cuisine !== 'all') { where.push('LOWER(p.cuisine) = LOWER(?)'); args.push(cuisine); }
  if (maxPrice) { where.push('(p.price_min IS NOT NULL AND p.price_min <= ?)'); args.push(Number(maxPrice)); }
  if (text) { where.push(`(p.name LIKE ? OR EXISTS (SELECT 1 FROM menu_items m WHERE m.place_id=p.id AND m.status='live' AND m.name LIKE ?))`);
    args.push(`%${text}%`, `%${text}%`); }

  const { DB } = await env();
  const rows = (await DB.prepare(`SELECT p.* FROM places p WHERE ${where.join(' AND ')} LIMIT 400`).bind(...args).all()).results as any[];
  const RANK: Record<string, number> = { jakim: 0, muslim_owned: 1, pork_free: 2, unverified: 3 };

  let list = rows.map((p) => ({ ...p, distance_km: km(lat, lng, p.lat, p.lng), open: openStatus(p.hours_json) }))
    .filter((p) => p.distance_km <= radius)
    .filter((p) => !openNow || p.open?.open === true);
  list.sort((a, b) =>
    sort === 'rating' ? (b.avg_rating - a.avg_rating) || a.distance_km - b.distance_km :
    sort === 'price' ? (a.price_min ?? 999) - (b.price_min ?? 999) :
    (RANK[a.halal_status] - RANK[b.halal_status]) || a.distance_km - b.distance_km);

  const total = list.length;
  return json({ total, items: list.slice(offset, offset + limit).map(pub) });
});

const pub = (p: any) => ({
  id: p.id, name: p.name, cuisine: p.cuisine, lat: p.lat, lng: p.lng, distance_km: p.distance_km,
  halal_status: p.halal_status, logo_url: p.logo_url, cover_url: p.cover_url, price_min: p.price_min, price_max: p.price_max,
  avg_rating: p.avg_rating, review_count: p.review_count, open: p.open, area: p.area ?? null,
});
```

Also add `GET /api/places/popular?lat&lng` (verified only, within 3 km, ordered by `review_count DESC, avg_rating DESC, distance`, limit 8) and `GET /api/places/:id` (place + live menu + approved photos + latest 2 reviews + `my_review` if logged in + `saved` if logged in).

**Done when:**
- Two different lat/lng values return different places, sorted by distance, verified first.
- Calling without lat/lng returns 400.
- `q=nasi lemak` finds places by dish.

### T3. Location per user (no fixed area)

**Problem:** the app never asks for location; "Seri Kembangan" is hard-coded for everyone.
**Find:** `Seri Kembangan` everywhere in the code (titles, placeholders, taglines, the map centre, the add-place pin) and remove all of it.
**Do:**
1. Use `LocationProvider` / `useUserLocation` (B6) everywhere.
2. **`components/LocationGate.tsx`**: wrap the Home lists, the Map and Ask. If `!ready`, show skeletons. If `!loc`, show this card instead of any list:
   - a 56px yellow circle with a pin icon (animate-float)
   - the title "Find halal food near you" (20/700)
   - the text "We use your location only to sort places near you." (13, muted)
   - a big yellow button **Use my location** (56px, glow) → `requestLocation()`
   - a secondary white button **Enter my area instead** → shows the area search (B7) inline, with 5 suggestions and **Pick on map**
   - If `status==='asking'`, a spinner on the button with "Finding you…".
   - If `status==='denied'`, a small amber note: "Location is blocked. Allow it from the lock icon next to the address bar, or type your area below." Open the area search automatically.
3. Show the `LocationPill` in the Home header (phone), the TopBar (tablet and laptop), on Map over the map, and in the Ask header.
4. Every data request sends `lat`/`lng` from `loc`. Re-fetch when `loc` changes.
5. **Empty state** (no places within 5 km): EmptyState with the plate 'nasi', "No halal places added near you yet", "Be the first to add one, or search a wider area.", and the buttons **Search 15 km** and **Add a place**.
6. The Login and Sign up tagline is "Halal food you can trust".

**Done when:**
- First open shows the location card and no hard-coded list.
- Use my location shows the browser prompt.
- DevTools > Sensors > another city changes the lists and distances.
- Denying shows the area search, and "Cyberjaya" lists Cyberjaya places.
- `grep -ri "seri kembangan" src app components` finds nothing.

### T4. Halal trust rules

**Find:** `Unverified`, `Hours not checked`, `Price not checked`, `Certificate photo checked by admin`.
**Do:**
- **Default lists (Home, Map, Ask) are verified only** (T2). At the end of Home's Nearby list, add a switch row: "Show unverified places". When it's on, re-fetch with `halal=any`. Unverified cards show the grey badge and the line "Not checked yet. Please confirm before eating." in 11px muted.
- **Delete every "Hours not checked", "Price not checked" and "not checked" label.** Unknown facts are simply not shown.
- **Proof card text from `halal_source`** (Place page):

```tsx
const proof = {
  jakim_portal: { title: 'JAKIM certified', line: `Checked on JAKIM Halal Portal · ${date(p.checked_at)}`,
    extra: [p.jakim_ref && `Ref: ${p.jakim_ref}`, p.cert_valid_until && `Valid until ${date(p.cert_valid_until)}`] },
  cert_photo: { title: 'JAKIM certified', line: `Certificate photo checked by admin · ${date(p.checked_at)}`, action: 'See certificate' },
  owner: { title: 'Muslim-owned', line: `Owner confirmed Muslim-owned · ${date(p.checked_at)}` },
  user: { title: 'Reported by students', line: 'Not yet confirmed by admin' },
}[p.halal_source] ?? null;
```

- If the certificate's `cert_valid_until` is in the past, show an amber "Certificate expired, being re-checked" note and treat the place as unverified in the lists.

**Done when:**
- The Home default list has zero Unverified places.
- No "not checked" text exists anywhere.
- The Pizza Hut proof card says "Checked on JAKIM Halal Portal · 3 Dec 2026", Ref 3010152, valid until 15 May 2028.

### T5. Restaurant logos and food photos

**Problem:** there are no images anywhere: no restaurant logos and no food photos, only a generic fork-and-knife icon.
**Do:**
1. Use `PlaceAvatar` (logo) and `FoodImage` (food) from B8 everywhere. Remove the generic icon from all place visuals.
2. **Chain logos:** in Admin → Brands, upload each logo once to R2 at `brands/<brand>.webp` (256×256, transparent). The places API sets `logo_url = '/img/brands/<brand>.webp'` when `logo_url` is empty and `brand` is set.
3. **Independent places:** the uploaded shop logo or signboard photo goes to `logo_url`. If there is none, the letter avatar shows.
4. **Food photos:** uploads from reviews, Add place and Add dish go to `place_photos` (status `pending`) or `menu_items.photo_url`. Admin approves them. `recalcPlace` sets `cover_url`. Until then, the cuisine plate shows. Never use stock photos as if they were the restaurant's food.
5. **Upload route** `app/api/upload/route.ts`:

```ts
import { env, handler, json, requireUser } from '@/lib/server';
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const form = await req.formData(); const file = form.get('file') as File | null; const kind = String(form.get('kind') || 'food');
  if (!file || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return json({ error: 'bad_file' }, 400);
  const key = `${kind}/${user.id}/${crypto.randomUUID()}.webp`;
  const { BUCKET } = await env();
  await BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: 'image/webp' } });
  return json({ url: `/img/${key}` });
});
```

`app/img/[...key]/route.ts` serves R2 objects with `Cache-Control: public, max-age=31536000, immutable` (404 if missing).

**Client resize** `lib/resizeImage.ts` (call it before uploading):

```ts
export async function toWebp(file: File, max = 800, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((r) => c.toBlob((b) => r(b!), 'image/webp', quality));
}
```

Use `max = 800` for food and `256` for logos.

6. **Where to show what:**

| Spot | Big | Small |
| --- | --- | --- |
| Popular card | FoodImage 112, `-mt-8` overlapping the card top | PlaceAvatar 30, absolute bottom-right of the image |
| List row | FoodImage 64 | PlaceAvatar 22 overlapping its bottom-right |
| Place header | FoodImage 180 (cover) | PlaceAvatar 52 next to the name, plus a photo strip (ScrollRow of 96px rounded-2xl thumbnails, tap to open full screen) |
| Dish card | FoodImage 56 (dish photo or plate) | none |
| Map pin | PlaceAvatar 28 inside the pin (FoodImage if there is no logo) | border colour = halal |
| Ask card | FoodImage 56 | PlaceAvatar 20 |

**Done when:**
- Chains show their logos on cards, pins and the place page.
- Independent places show a logo or a letter avatar.
- Every card has a photo or a cuisine plate.
- No fork-and-knife placeholder remains.

### T6. Menu and popular dishes

**Do:**
- `/api/places/:id` returns `menu` (live, `is_popular DESC, name`).
- **Place page "Popular dishes":** a ScrollRow of dish cards. Each card is 112px wide, white, rounded 20, shadow-soft and 12px padded, with FoodImage 56 centred, the name (13/600, 2-line clamp, centred) and the price `RM 8.00` (13/700, "RM" in `text-accent-dark`, 11px). Below it, a **See full menu (12)** button expands a list: name on the left, price on the right, 1px `#F0ECE6` dividers, popular items marked with a small "Popular" chip.
- **No dishes:** "No menu yet. Know what they serve?" with an **Add a dish** button (login required → `/login?next=`).
- **Add a dish** (Sheet): name (required, max 60), price RM (number, 0 to 500, 2 decimals), optional photo (resize + upload), "Popular dish?" toggle. Users submit as `pending`; admins as `live`. Show the toast "Thanks! We'll add it after a quick check."
- **APIs:**
  - `POST /api/places/:id/menu` (requireUser; validate; insert)
  - `PATCH` and `DELETE /api/menu/:id` (requireAdmin)
  - Call `recalcPlace` after each.
- **Cards:** show the price range `RM 6–12` from price_min/price_max (or `RM 8` if equal). Hide it if unknown.

**Done when:** Pizza Hut and the seeded places show dishes with prices, searching a dish name finds places, and the price range shows on cards.

### T7. Home page

**Find:** `Let's find`, `Popular near you`, `Nearby ·`, `Cuisines`.
**Do (exact layout):**

*Phone (< 640), from Main.dc.html:*
1. Header row (`px-5 pt-4`): LocationPill on the left, avatar 44 (or a Log in button) on the right.
2. Title: "Let's find<br/>halal food <span class='text-accent-dark'>nearby</span>" (28/700, leading 1.15).
3. **Search row:** `<div class="flex gap-2.5">` containing the input wrapper `flex-1 min-w-0 h-[52px] rounded-input bg-white shadow-soft` and the AI button `w-[52px] h-[52px] flex-none rounded-input bg-accent grid place-items-center` (right now it is squashed to 20px). Typing searches name + dish (debounced 300 ms, results replace the lists, with a "Clear" × in the input).
4. **Quick filters** (ScrollRow): Open now, Under RM10, JAKIM only, Top rated. Toggle chips: off = white with border, on = `bg-accent` + a ✓ icon. They combine. When any is on, a "Clear" text button shows at the end.
5. **Cuisines** (ScrollRow): chip = 44px, an icon circle with PlateArt 28 + the label. Active = `bg-accent`. Capitalise the labels.
6. **Popular near you** (ScrollRow on phone): cards 160px wide, `pt-0 pb-4 px-3.5 mt-9 rounded-card bg-white shadow-card text-center`, FoodImage 112 `-mt-9 mx-auto` + PlaceAvatar 30, name (14/600, 2-line clamp), `area · 0.6 km` (11 muted), HalalBadge, price (15/700).
7. **Nearby · {total}**: a list of `PlaceRow` (below), then **Show more** (loads 20 more), then the "Show unverified places" switch.
8. Wrap the page in `.has-bottom-nav`.

*Tablet (640–1023):* TopBar. Hero row (title + search). Below the hero, a **map card** 260px (`rounded-card overflow-hidden`, a static Leaflet map of the nearby pins, non-interactive, with a "Open map" pill) → `/map`. Popular as a `grid grid-cols-4 gap-4` (no scroll). Nearby as `grid grid-cols-2 gap-3` of PlaceRow. Text: titles 16, meta 13.

*Laptop (≥ 1024), from Web.dc.html:*
- Max 1280, `grid grid-cols-[1fr_360px] gap-7`.
- **Left:** a yellow hero card (`bg-accent rounded-[28px] p-7`) with the title (38/700), the subtitle "Every place shows why it is halal", a dark **Ask MakanMana AI** button and two floating plates (FoodImage 150 and 110, `animate-float`). Then the chips row, Popular `grid-cols-4`, and Nearby `grid-cols-3`.
- **Right column** (sticky top 88): a map panel 420px with an "Open full map" button, plus the "Halal labels" legend card (the four badges with one line each).

**`components/PlaceRow.tsx`:**

```tsx
export function PlaceRow({ p }: { p: PlacePub }) {
  return (
    <Link href={`/places/${p.id}`} className="flex items-center gap-3 bg-white rounded-[20px] p-2.5 pr-3 shadow-soft active:scale-[.98] transition">
      <div className="relative"><FoodImage src={p.cover_url} cuisine={p.cuisine} size={64} />
        <div className="absolute -bottom-1 -right-1"><PlaceAvatar logo={p.logo_url} name={p.name} size={22} /></div></div>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold truncate">{p.name}</p>
        <p className="text-xs text-muted truncate">{[cap(p.cuisine), fmtKm(p.distance_km), price(p)].filter(Boolean).join(' · ')}</p>
        <div className="mt-1 flex items-center gap-2 flex-wrap">
          <HalalBadge status={p.halal_status} />
          {p.review_count > 0 && <span className="text-[11px] font-semibold">★ {p.avg_rating.toFixed(1)} <span className="text-muted font-normal">({p.review_count})</span></span>}
          <OpenLabel open={p.open} />{/* client-only, renders nothing if null */}
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-muted" aria-hidden />
    </Link>
  );
}
const price = (p: any) => p.price_min == null ? '' : p.price_min === p.price_max ? `RM ${p.price_min}` : `RM ${p.price_min}–${p.price_max}`;
```

- **Loading:** 6 Skeleton rows. **Error:** EmptyState "Couldn't load places" + **Try again**.
- Cards fade in (`animate-up` with a 40 ms stagger, using `style={{animationDelay}}`).

**Done when:**
- Home matches Main.dc.html on phone and Web.dc.html on laptop.
- The AI button is 52×52 and fully visible at 390px.
- There are no scrollbars.
- Filters work and combine.
- There is no hydration error in the console.

### T8. Place page

**Find:** `See on map`, `Report a problem`, `Directions`, `Write a review`.
**Do:**

*Phone:*
1. **Header:** a yellow band 200px (`bg-accent rounded-b-[36px]`) with faint doodles (circles and a squiggle at 30% opacity). Top row: back (44 white circle) on the left; on the right, heart (save), share and flag (report, `text-danger`), each a 44 white circle.
2. **Hero:** FoodImage 180 `-mt-24 mx-auto`, animate in (scale .9→1, rotate -10→0, .6s).
3. **Name block (centred):** PlaceAvatar 36 + the name (22/600), then `Western · 0.6 km · ★ 4.6 (128)` (13 muted; rating only if there are reviews), then the address (12 muted, 2 lines).
4. **Info chips** (wrap, centred), known facts only: 🕒 "Open till 10 PM" (green) / "Closed now", "RM 6–12", "Surau nearby". Use icons, not emoji.
5. **Halal proof card** (T4): white card, rounded 20, left icon tile in `bg-jakim-bg`, title, line, extras, and **See certificate** if there is a photo.
6. **Photos** strip (if any). **Popular dishes** (T6).
7. **Reviews card:**
   - Header "Reviews" + `★ 4.6 · 128 reviews` + a **Write a review** button (`bg-accent-light`, 36px). If the user already reviewed, it says **Edit your review**.
   - The 2 latest reviews: avatar letter, name, stars, date ("2 days ago"), text (3-line clamp), optional photo thumbnail.
   - **See all reviews** → `/places/[id]/reviews` (paginated).
   - Empty: "No reviews yet. Be the first!"
8. **Sticky action bar** (no bottom nav on this page): `fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-pop flex gap-2.5`. It has a Share button (56px square, white, border) and **Get directions** (flex-1, 56px, bg-accent, glow, navigation icon). Get directions opens a Sheet with:
   - **Google Maps** → `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`
   - **Waze** → `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`
   - **Grab** → try `grab://open?screenType=BOOKING&dropOffLatitude=${lat}&dropOffLongitude=${lng}&dropOffAddress=${encodeURIComponent(name)}`; after 800 ms, if the page is still visible, open `https://www.grab.com/my/transport/`
   - **See on map** → `/map?place=${id}`
9. **Share:** `navigator.share({ title: name, text: 'Halal food on MakanMana', url })`, falling back to copy link + toast, plus a "Share on WhatsApp" option `https://wa.me/?text=${encodeURIComponent(name + ' ' + url)}`.
10. **Save (heart):** if logged out → `/login?next=`. Otherwise toggle saved in "All". Toast "Saved to All · Change", where Change opens a Sheet to pick or create a list. The heart fills `text-fav`.

*Tablet and laptop:* `max-w-[1100px] mx-auto grid grid-cols-[1fr_360px] gap-7`. Left: hero (FoodImage 140, left-aligned with the name), proof, photos, dishes, reviews. Right: a sticky card (top 88) with a mini map (200px, one pin), distance + walk/drive times, today's hours, price range, the **Google Maps / Waze / Grab** buttons (stacked, 48px) and **See on map**. No sticky bottom bar on these sizes.

- **Metadata:** `export async function generateMetadata({ params })` → title `${name} · MakanMana`, description `${cuisine} · ${halal label} · ${area}`, and `og:image` = cover_url.
- **404:** an unknown id shows the app's not-found page ("We couldn't find that place", a Home button).

**Done when:**
- The Pizza Hut page shows the logo, cover or plate, correct proof, dishes, the rating summary and reviews.
- Phone has the sticky Get directions bar and no bottom nav.
- iPad and laptop show 2 columns.
- The tab title is the place name.

### T9. Map page

**Find:** the `/map` page and the Leaflet component.
**Do:** `components/map/MapView.tsx`, loaded with `dynamic(() => import(...), { ssr: false })`:

```tsx
'use client';
import L from 'leaflet'; import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster'; import 'leaflet.markercluster/dist/MarkerCluster.css';

const ring = { jakim: '#1F6B3A', muslim_owned: '#2F4A9A', pork_free: '#8A5A00', unverified: '#9A94A3' } as const;
function pinIcon(p: PlacePub, selected = false) {
  const s = selected ? 52 : 40;
  const inner = p.logo_url ? `<img src="${p.logo_url}" style="width:70%;height:70%;object-fit:contain"/>`
                           : `<img src="/plates/${plateFor(p.cuisine)}.svg" style="width:85%;height:85%"/>`; // export PlateArt SVGs to /public/plates
  return L.divIcon({ className: '', iconSize: [s, s + 8], iconAnchor: [s / 2, s + 8],
    html: `<div style="width:${s}px;height:${s}px;border-radius:50%;background:#fff;border:3px solid ${selected ? '#E0A800' : ring[p.halal_status]};
      box-shadow:0 4px 12px rgba(20,15,31,.18);display:grid;place-items:center;overflow:hidden">${inner}</div>
      <div style="width:0;height:0;margin:-2px auto 0;border:6px solid transparent;border-top-color:${selected ? '#E0A800' : '#fff'}"></div>` });
}
const clusterIcon = (c: any) => L.divIcon({ className: '', iconSize: [44, 44],
  html: `<div style="width:44px;height:44px;border-radius:50%;background:#FEDB71;border:3px solid #fff;box-shadow:0 6px 16px rgba(224,168,0,.35);
    display:grid;place-items:center;font:600 14px Poppins;color:#140F1F">${c.getChildCount()}</div>` });
const youIcon = L.divIcon({ className: '', iconSize: [18, 18],
  html: `<div style="position:relative;width:18px;height:18px"><span class="animate-pulseDot" style="position:absolute;inset:0;border-radius:50%;background:#3B82F6"></span>
    <span style="position:absolute;inset:0;border-radius:50%;background:#3B82F6;border:3px solid #fff"></span></div>` });
```

**Behaviour:**
1. Create the map with `zoomControl: false` and add `L.control.zoom({ position: 'bottomright' })` (tablet and laptop only). Use the OSM tiles with attribution.
2. **Missing-tiles fix:** `requestAnimationFrame(() => map.invalidateSize())` after mount, plus a `ResizeObserver` on the container calling `map.invalidateSize()`, plus the `orientationchange` event. The container height is `h-[calc(100dvh-64px)]` on tablet and laptop, and `h-[100dvh]` on phone (with the bottom nav overlapping).
3. Fetch places with `lat/lng` and `radius_km=10` (T2, verified unless the toggle is on). Add them to `L.markerClusterGroup({ iconCreateFunction: clusterIcon, showCoverageOnHover: false, maxClusterRadius: 50 })`.
4. **Focus a place:** read `?place=ID`. Fetch `/api/places/ID` if it isn't loaded, then `map.setView([lat,lng], 17)`, swap that marker's icon to `pinIcon(p, true)`, open the sheet and fetch the route. `?ids=1,2,3` (from Ask) fits the bounds to those pins.
5. **User:** add a `youIcon` marker at the user's location. The **Locate** button (48 white circle, bottom right, above the sheet) calls `requestLocation()` and recentres.
6. **Top bar over the map (phone):** `absolute top-3 inset-x-3 z-[500] flex gap-2`: back (48 white), a search input ("Search on map", filters the markers by name or dish), and a filter button (48 bg-accent) opening the Home filter Sheet. Below it, the LocationPill.
7. **Bottom sheet** (phone) / floating card (tablet and laptop, `absolute right-4 bottom-4 w-[380px]`):
   - Handle, FoodImage 64 + PlaceAvatar, name (16/600), address (12 muted), HalalBadge, and the open label.
   - Three stat tiles (`grid grid-cols-3 gap-2`, `bg-bg rounded-2xl p-2.5 text-center`): **walk** `walkMin(km)` "min walk (est.)", **drive** `driveMin(km)` "min drive (est.)", **distance** `fmtKm(km)`.
   - If there is no user location, replace the tiles with "Turn on location to see distance" + **Use my location**. **Never show 0.0 km.**
   - Buttons: **Show route** (white), then a row of **Google Maps** (bg-accent), **Waze** and **Grab**, then **View place** (a text link to `/places/ID`).
8. **Route:**

```ts
async function drawRoute(map: L.Map, from: [number, number], to: [number, number], layer: L.LayerGroup) {
  layer.clearLayers();
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/foot/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`);
    const d = await r.json(); const coords = d.routes[0].geometry.coordinates.map(([x, y]: number[]) => [y, x]);
    L.polyline(coords, { color: '#140F1F', weight: 5, dashArray: '10 10', lineCap: 'round' }).addTo(layer);
  } catch { L.polyline([from, to], { color: '#140F1F', weight: 4, dashArray: '8 10' }).addTo(layer); }
  map.fitBounds(L.latLngBounds([from, to]).pad(0.3));
}
```

9. **Tablet and laptop:** a left panel (`w-[340px] h-full overflow-y-auto bg-bg p-4`) listing the places in the current map view (`map.on('moveend')` → filter by `map.getBounds().contains`). Use PlaceRow (compact). Hovering a row highlights its pin; clicking selects it.
10. On the map page, the phone bottom nav stays visible, but the sheet sits above it (`bottom: 78px + safe area`).

**Done when:**
- "See on map" from Pizza Hut opens the map at zoom 17 on Pizza Hut with its card open and the route drawn (when location is on).
- There are no grey tiles at any size.
- Pins show logos or plates with halal-coloured rings and cluster when zoomed out.
- The broken "44"-like pins are gone.
- No 0.0 km anywhere.

### T9a. "See on map" must open that restaurant automatically (top priority bug)

**Problem (confirmed on the live app):** "See on map" on a Place page opens `/map` with nothing selected. The restaurant's preview card (the bottom sheet with walk / drive / distance / Show route / Google / Waze / Grab / View place) only appears after the user finds the pin and taps it by hand.

**Required behaviour:** "See on map" → the map opens **already centred and zoomed on that restaurant**, its pin is highlighted, and its preview card is **open straight away** (and the route drawn if location is on). No extra tap.

**Do:**

1. **Place page link** (search `See on map`):

```tsx
<Link href={`/map?place=${place.id}`} className="...">See on map</Link>
```

Every other "map" link to a single place (the Ask cards, the Get directions sheet, the laptop mini map) uses the same `?place=` URL. A list of places uses `/map?ids=1,2,3`.

2. **Map page reads the URL** (`app/map/page.tsx`, client):

```tsx
'use client';
import { useSearchParams, useRouter } from 'next/navigation';
const sp = useSearchParams(); const router = useRouter();
const placeId = sp.get('place') ? Number(sp.get('place')) : null;
const ids = sp.get('ids')?.split(',').map(Number).filter(Boolean) ?? [];
// pass to <MapView focusId={placeId} focusIds={ids} onSelect={select} onClose={close} />
```

Wrap the page in `<Suspense>` (required for `useSearchParams` in the App Router).

3. **MapView focuses after both the map AND the data are ready.** Don't rely on the marker list already containing the place, because it may be outside the loaded radius or filtered out (for example unverified):

```tsx
const [selected, setSelected] = useState<PlacePub | null>(null);
const markers = useRef(new Map<number, L.Marker>());

useEffect(() => {
  if (!mapReady || !focusId) return;
  let cancelled = false;
  (async () => {
    let p = places.find((x) => x.id === focusId);
    if (!p) { // not in the current list -> fetch it directly and add its marker
      const r = await fetch(`/api/places/${focusId}${loc ? `?lat=${loc.lat}&lng=${loc.lng}` : ''}`);
      if (!r.ok) return; p = (await r.json()).place;
      if (!markers.current.has(p.id)) addMarker(p); // adds to the cluster group
    }
    if (cancelled || !p) return;
    selectPlace(p, { fly: true });
  })();
  return () => { cancelled = true; };
}, [mapReady, focusId, placesLoaded]); // placesLoaded flips true after the first fetch

function selectPlace(p: PlacePub, { fly = false } = {}) {
  // reset the old selected pin, highlight the new one
  if (selected) markers.current.get(selected.id)?.setIcon(pinIcon(selected, false));
  const m = markers.current.get(p.id);
  m?.setIcon(pinIcon(p, true)); m?.setZIndexOffset(1000);
  // make sure it is not hidden inside a cluster
  if (m) clusterGroup.zoomToShowLayer(m, () => {});
  // centre slightly ABOVE the pin so the bottom sheet does not cover it
  const sheetH = window.innerWidth < 640 ? 300 : 0;
  const target = map.project([p.lat, p.lng], 17).add([0, sheetH / 2]);
  fly ? map.flyTo(map.unproject(target, 17), 17, { duration: 0.6 }) : map.setView(map.unproject(target, 17), 17);
  setSelected(p); // opens the preview card immediately
  if (loc) drawRoute(map, [loc.lat, loc.lng], [p.lat, p.lng], routeLayer); // auto-route when location is known
}
```

4. **Keep the URL in sync,** so Back, Share and refresh all work:
   - tapping a pin → `selectPlace(p)` and `router.replace('/map?place=' + p.id, { scroll: false })`
   - closing the card (×) → `setSelected(null)`, reset the pin icon, clear the route, `router.replace('/map', { scroll: false })`
   - refreshing `/map?place=77` opens the same card again

5. **`/map?ids=1,2,3`** (from Ask): fit the bounds to those pins (`map.fitBounds(bounds.pad(0.25))`), highlight them, and open the card for the first one.

6. **Preview card fixes** (seen in the screenshot):
   - The meta line shows "· Hours not checked" with a stray leading dot. Build it with `[cap(cuisine), openLabel].filter(Boolean).join(' · ')` and never show "Hours not checked".
   - Add the food photo or plate (FoodImage 56) and the logo (PlaceAvatar 24) left of the name, plus the address line.
   - Rename the button "Google" to **Google Maps**.
   - **Phone:** make the card compact (max height 46% of the screen; the stats row, then the buttons). It can be dragged up to see more. The selected pin must stay visible above the card.
   - **Laptop and tablet:** don't stretch the card across the full width. Use a floating card `absolute right-4 bottom-4 w-[380px]` (or the left list panel from T9), so the map stays visible.
   - Unverified places (like "Mishaltit" here) only appear on the map when the "Show unverified" toggle is on. When they do, the card shows the warning "Not checked yet. Please confirm before eating."
   - The pins with the strange "44"-like glyph must be replaced by the logo or plate pins from T9.

**Done when:**
- From the Pizza Hut page, tapping **See on map** opens the map zoomed on Pizza Hut. Its pin is yellow and bigger, its preview card is already open (no tap needed), and the route is drawn if location is on.
- The same works for a place outside the current map area and for an unverified place.
- Refreshing `/map?place=77` shows the same thing.
- Closing the card removes `?place` from the URL.
- Browser Back from the map returns to the Place page.

### T10. Ask MakanMana (smart, honest, good-looking)

**Problem:** the replies show "Basic search" (the model isn't being called). It ignores "cheap" and "open now", suggests unverified places, the page is mostly empty, and the chips are cut off on phone.
**Find:** `Basic search`, `Ask MakanMana`, the ask API route.

**Backend** `app/api/ask/route.ts`:

```ts
import { env, handler, json } from '@/lib/server';

type Filters = { intent: 'search'|'follow_up'|'off_topic'|'greeting'|'clarify'; dish: string|null; cuisine: string|null;
  max_price: number|null; open_now: boolean; halal_min: 'jakim'|'muslim_owned'|'any'; radius_km: number;
  sort: 'distance'|'rating'|'price'; needs: string[]; ref_index: number|null; clarify_question: string|null };

const UNDERSTAND = `You turn a user's food question (English or Malay) into search filters for a halal food app in Malaysia.
Return ONLY JSON with keys: intent, dish, cuisine, max_price, open_now, halal_min, radius_km, sort, needs, ref_index, clarify_question.
Rules: murah/cheap/budget -> max_price 10 unless a number is given. "buka sekarang"/"open now"/"now" -> open_now true.
"dekat"/"near me"/"nearby" -> radius_km 3; default radius_km 5. "JAKIM" -> halal_min "jakim"; default "muslim_owned".
Supper/late night -> needs ["late"]. Surau/prayer -> needs ["surau"]. "the first/second one" -> ref_index 0/1.
For follow-ups, start from LAST_FILTERS and change only what the user changed. If the question is not about food/places -> intent "off_topic".
If it is too vague to search (e.g. "hungry") -> intent "clarify" and a short clarify_question.`;

const ANSWER = `You are MakanMana's friendly halal food helper. Use ONLY the places in <places>. Never mention any place, dish,
price, opening hour or halal status that is not in <places>. Reply in the user's language (English or Malay), 1–3 short sentences.
For each pick give a short reason: halal level, distance, the matching dish and price, open status. If something is unknown, say so.
If <places> is empty, say nothing matched and suggest ONE change (wider area, any halal status, or no price limit).`;

async function llm(system: string, user: string, jsonMode: boolean, e: any): Promise<string | null> {
  if (e.ILMU_API_KEY && e.ILMU_API_URL) { // ILMU: adapt to its API format (OpenAI-compatible example below)
    try {
      const r = await fetch(`${e.ILMU_API_URL}/chat/completions`, { method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${e.ILMU_API_KEY}` },
        body: JSON.stringify({ model: e.ILMU_MODEL, temperature: 0.2, ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) });
      if (r.ok) return (await r.json()).choices[0].message.content;
    } catch {}
  }
  if (e.GEMINI_API_KEY) { // Google AI Studio free tier
    try {
      const model = e.GEMINI_MODEL || 'gemini-2.0-flash';
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${e.GEMINI_API_KEY}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: 0.2, ...(jsonMode ? { responseMimeType: 'application/json' } : {}) } }) });
      if (r.ok) return (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? null;
    } catch {}
  }
  return null;
}

export const POST = handler(async (req) => {
  const { messages, lat, lng, last_filters, last_ids } = await req.json();
  if (!isFinite(lat) || !isFinite(lng)) return json({ error: 'location_required' }, 400);
  const e = await env(); const text = String(messages.at(-1)?.content || '').slice(0, 500);
  const history = messages.slice(-6).map((m: any) => `${m.role}: ${m.content}`).join('\n');

  let mode: 'ai' | 'basic' = 'ai';
  let f: Filters | null = null;
  const raw = await llm(UNDERSTAND, `LAST_FILTERS: ${JSON.stringify(last_filters || null)}\nCHAT:\n${history}`, true, e);
  try { f = raw ? JSON.parse(raw) : null; } catch { f = null; }
  if (!f) { mode = 'basic'; f = basicParse(text); } // keyword fallback: murah, buka, jakim, dish words

  if (f.intent === 'off_topic') return json({ reply: 'I can only help find halal food in MakanMana.', places: [], filters: null, mode });
  if (f.intent === 'clarify') return json({ reply: f.clarify_question, places: [], filters: last_filters, mode });
  if (f.intent === 'greeting') return json({ reply: 'Hi! What are you craving? Try "nasi lemak under RM10" or "JAKIM burger near me".', places: [], filters: null, mode });

  const places = await searchPlaces(e.DB, { lat, lng, ...f, ref_ids: f.ref_index != null ? last_ids : null }); // reuse the T2 logic + menu match
  // searchPlaces returns max 5 with: id,name,cuisine,distance_km,halal_status,logo_url,cover_url,price_min,price_max,open,match_dish,match_price,has_surau

  let reply: string | null = null;
  if (places.length && mode === 'ai')
    reply = await llm(ANSWER, `User asked: ${text}\n<places>${JSON.stringify(places)}</places>`, false, e);
  if (!reply) reply = places.length ? templateReply(places, f) : noMatchReply(f); // deterministic, honest text
  reply = stripUnknownNames(reply, places); // remove any capitalised place-like name not in places

  return json({ reply, places, filters: f, mode });
});
```

Also write `basicParse`, `templateReply` (for example "Found 3 halal places for nasi lemak near you. Closest: Warung X (Muslim-owned, 0.7 km, RM6)."), `noMatchReply` and `stripUnknownNames` in `lib/ask.ts`. **Only `mode: 'basic'` shows the small "Basic search" note.** Log which model was used. Set the secrets `GEMINI_API_KEY` (and `ILMU_API_KEY`, `ILMU_API_URL`, `ILMU_MODEL` if ILMU access exists).

**Frontend** `app/ask/page.tsx` (from Ask.dc.html):
- **Layout:** `flex flex-col h-[100dvh]` (phone) or `h-[calc(100dvh-64px)]` (tablet and laptop), `max-w-[760px] mx-auto`.
- **Header:** AI avatar (40 bg-accent circle + sparkle), "Ask MakanMana" (16/600), "Answers only from checked places" (11 muted); on the right, the LocationPill and **New chat** (icon button).
- **Empty state:** a white card (rounded-card, shadow-card, p-6, centred) with a floating FoodImage 88 (plate 'nasi'), "Hi! What are you craving?" (18/700) and "Ask in English or Malay. I only suggest places in MakanMana." (13 muted). Under it, chips in `flex flex-wrap gap-2 justify-center` (**wrap, never cut off**): "Nasi lemak under RM10", "JAKIM burger near me", "Late night supper", "Makan murah dekat sini", "Cafe near a surau". Tapping one sends it.
- **Messages:**
  - User: `ml-auto max-w-[80%] bg-ink text-white rounded-[20px_20px_6px_20px] px-4 py-3 text-sm`.
  - AI: `max-w-[88%] bg-white shadow-soft rounded-[20px_20px_20px_6px] px-4 py-3 text-sm text-[#3A3348]`, with the AI avatar 28 at the left of the first bubble in a group.
- **Under an AI reply:**
  1. **Understood filters** as removable chips (`bg-accent-light rounded-chip px-3 h-8 text-xs` + ×), for example "Nasi lemak ×", "≤ RM10 ×", "Open now ×", "JAKIM ×". Tapping × re-asks the same question with that filter removed (send `last_filters` minus that key).
  2. **Place cards:**

```tsx
<div className="bg-white rounded-[20px] shadow-soft p-2.5 flex gap-3 items-center">
  <div className="relative"><FoodImage src={p.cover_url} cuisine={p.cuisine} size={56} />
    <div className="absolute -bottom-1 -right-1"><PlaceAvatar logo={p.logo_url} name={p.name} size={20} /></div></div>
  <div className="flex-1 min-w-0">
    <p className="text-sm font-semibold truncate">{p.name}</p>
    <p className="text-[11px] text-muted truncate">{[fmtKm(p.distance_km), p.match_dish && `${p.match_dish}${p.match_price ? ' RM' + p.match_price : ''}`, p.open?.label].filter(Boolean).join(' · ')}</p>
    <div className="mt-1 flex gap-1.5 items-center"><HalalBadge status={p.halal_status} />
      <a href={gmaps(p)} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-accent">Directions</a>
      <SaveButton id={p.id} small /><Link href={`/places/${p.id}`} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-bg">View</Link></div>
  </div>
</div>
```

  3. **Show all on map** → `/map?ids=…` (when there are 2 or more places).
- **Typing indicator:** three 7px `bg-accent-dark` dots with `animate-bounceDot` and delays 0, .15 and .3 s, inside an AI bubble.
- **Error:** an AI bubble "Something went wrong." + **Retry** (resends the last message).
- **Input bar:** `sticky bottom-0 bg-bg/95 backdrop-blur pt-2 pb-[calc(12px+env(safe-area-inset-bottom))]`. Above the bottom nav on phone (`mb-[78px]`). Input 54px rounded 18 white shadow-soft, placeholder "Ask in English or Malay…". The send button is 54 bg-accent, disabled (opacity .4) when empty. Enter sends; Shift+Enter adds a new line.
- Auto-scroll to the newest message with `scrollIntoView({ behavior: 'smooth', block: 'end' })`. Keep the chat in `sessionStorage`. **New chat** clears it.
- If there's no location, show the LocationGate card first (T3).

**Done when:**
- "Cheap nasi lemak open now near me" returns verified places with nasi lemak ≤ RM10 that are open, each with a reason, or honestly says none match and suggests a change.
- "which one has a surau?" works as a follow-up.
- "what is the capital of Japan" gets the fixed reply.
- The chips wrap on phone.
- "Basic search" never shows when an API key is set.

### T11. Login and Sign up

**Find:** `Honest halal food`, `Join MakanMana`, `Browse without`.
**Do:**

*Layout (all sizes):*
- The page is `min-h-[100dvh] grid place-items-center px-5 py-8`. On tablet and laptop, keep the TopBar above it.
- **One card:** `w-full max-w-[440px] bg-white rounded-[32px] shadow-card overflow-hidden`.
- **Card top** (`relative h-[220px] bg-white`):
  - the back button (44 circle, `absolute top-4 left-4`)
  - 4 floating FoodImage plates fully inside (for example 56 at top-left 24/40, 50 at top-right 24/30, 40 at left 60/140, 44 at right 56/130), each with `animate-float` and different delays
  - centred: the bowl Logo 64 in a yellow rounded square (glow), "MakanMana" (22/700) and "Halal food you can trust" (12 muted)
- **Tabs** (Login | Sign up): an underline tab bar, active `border-b-[3px] border-accent font-semibold`. Clicking a tab changes the route (`/login` and `/signup`) and keeps `?next`.
- **Form** `p-6 pt-2 space-y-4`.

*Inputs:*
- The label is 12px muted, above the input.
- Input: `h-12 w-full bg-transparent border-0 border-b-[1.5px] border-[#E3DDD3] focus:border-accent-dark outline-none text-[15px] placeholder:text-muted-2`.
- Password fields get an eye button (44px hit area, `aria-label="Show password"`).
- Set `autocomplete`: email → `email`; Login password → `current-password`; Sign up password → `new-password`; name → `name`.

*Validation:*
- Run it on blur and on submit. Show the error text under the field in 12px `text-danger`, and give the input `aria-invalid`.
- **Rules:**
  - name is 2 to 50 characters
  - the email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
  - the password must be at least 8 characters
  - confirm must equal the password
- **Server errors map to:** "This email is already registered. Log in instead?" (with a link), "Wrong email or password", and "Too many tries. Please wait a minute."
- **Submit button:** 56px bg-accent glow. While sending it shows a spinner + "Logging in…" and is disabled.

*Bottom of the card:* "New here? **Create an account**" / "Already have an account? **Log in**", then "Browse without logging in" (13 muted, underline).

*After success:* `router.replace(next || '/')`, plus the toast "Welcome, {first name}!".

*Protected pages:* Saved, Profile, Add, Review, Report and Admin redirect to `/login?next=<path>` (via middleware or a server check). The Login page shows a soft yellow note at the top, for example "Log in to save places" or "Log in to write a review".

*Background:* on these pages the decorations are behind the card only (`.bg-deco`, opacity .25), and nothing crosses the inputs.

**Done when:**
- The card is centred at every size.
- No plate is cut off.
- The bowl logo replaces "M".
- No decoration overlaps the fields.
- Wrong inputs show clear errors.
- `next` returns the user to where they started.

### T12. Logged-in screens

**Write a review** (`/places/[id]/review`):
- A centred card, `max-w-[560px]`.
- Place summary row: FoodImage 48 + PlaceAvatar + name + badge.
- The heading "How was the food?" (16/600, centred). Stars are 44px buttons with an 8px gap; keep the labels Not good / Okay / Good / Really good / Amazing.
- Textarea: 120px, max 500, with a counter `0/500`.
- Photo: a picker with a preview thumbnail (96px, rounded 16, × to remove). Resize and upload on submit.
- **Post review** is disabled until there's a rating. Tapping it anyway shows "Please pick a rating".
- `POST /api/places/:id/reviews`: requireUser; rating 1 to 5; text ≤ 500; upsert by `(user_id, place_id)`; then `recalcPlace`.
- After posting: `router.replace('/places/ID#reviews')` + the toast "Thanks! Your review is live".
- If the user already reviewed: prefill, the button says **Update review**, plus a **Delete review** text button (with confirm).

**Report wrong info** (`/places/[id]/report`):
- A centred card, `max-w-[560px]`.
- Replace the technical note with "Thanks for keeping MakanMana honest. An admin will check this."
- Reasons are radio cards: 52px, white, rounded 16, border `#F0ECE6`; selected = `border-accent-dark bg-[#FFFBEB]` with a filled dot.
- Note: optional, max 300.
- **Send to admin** is disabled until a reason is picked.
- `POST /api/places/:id/reports`: requireUser. If the same user has a pending report with the same reason for this place, return 409 → "You already reported this. We'll check it soon."
- After sending: go back + the toast "Report sent. Thank you!".
- Backend only: when 3 or more pending "halal_wrong" reports exist, set `places.under_review = 1`. The Place page then shows the amber note "Being checked by admin".

**Profile** (`/profile`):
- **Header card:** avatar (photo or letter, 72), name, email, "Member since Dec 2026" (from `created_at`; remove the "MakanMana Seri Kembangan" line).
- **Three stat tiles:** reviews, places added, photos.
- **Menu rows** (56px white rounded 18):
  - Edit profile (name + avatar upload)
  - My reviews (list, with edit or delete)
  - My contributions (places, dishes and photos with status chips: Pending (amber), Approved (green), Rejected (grey))
  - Saved lists
  - Language
  - **Admin panel** (admins only, with a pending-count badge)
- **Log out** is a normal row.
- **Delete account** is at the very bottom as a small red text link. It opens a confirm Sheet: "Delete your account? Your reviews and saved places will be removed. This can't be undone.", where the user types `DELETE` to enable the red button.
- **Language:** make the English / Bahasa Melayu switch work for all UI labels (a simple `messages/en.json` + `ms.json` with a `t()` helper), or remove the row until it works.

**Saved** (`/saved`):
- **Header:** "Saved places" + a **+ New list** text button (not just "+").
- **List chips:** All, then the user's lists (ScrollRow).
- **Grid:** `grid grid-cols-2 tab:grid-cols-3 lap:grid-cols-4 gap-4 pt-8`, using Popular-style cards (FoodImage overlapping, logo, name, km, badge, price) with a heart to remove (plus an Undo toast).
- **Empty:** EmptyState (plate 'satay'), "No saved places yet", "Tap the heart on any place to save it here.", and **Find places**.
- **New list** Sheet: name (max 30). Long-press or the ⋯ menu on a list chip → Rename or Delete.

**Add a halal place** (`/add`):
- A centred `max-w-[640px]` form in 4 sections with headers and step numbers:
  1. **Name & location:** name (required); address with autocomplete (B7 search); a map 220px with a draggable pin starting at the **user's location** (not Seri Kembangan); "Use my location"; the pin coordinates shown small.
  2. **Halal status:** one radio-card group: **JAKIM certified** (shows a required "Certificate photo or JAKIM portal number" field), **Muslim-owned**, **Pork-free only**. Remove the separate "I believe it is JAKIM certified" checkbox and remove the "Not halal" option.
  3. **Photos:**
     - **Shop logo or signboard** (1 photo, square crop preview)
     - **Food photos** (up to 5, a grid of previews with ×)
  4. **Details:**
     - cuisine (a dropdown of the app's cuisines)
     - price chips (Under RM10 / RM10–20 / RM20–40 / RM40+)
     - opening hours (a "Same every day" toggle with open and close time inputs, or a per-day editor)
     - surau nearby (toggle)
     - **Dishes** (optional repeatable rows: name + price, "+ Add another")
- Inline validation; the submit button is sticky on phone.
- After submit: a success screen with a floating plate, "Thanks! An admin will check it soon.", and **See my contributions** / **Back to Home**.
- Before inserting, check for duplicates: a place with a similar name within 80 m returns "This place may already exist" with a link to it.

**Admin** (`/admin`):
- Non-admins and logged-out users: **redirect to Home** (or the normal 404). Remove the "Admin only… set it in the database" message.
- Never show admin links to non-admins. Every `/api/admin/*` route calls `requireAdmin` (403).
- For admins: tabs **New places · Reports · Reviews · Dishes · Photos · Brands**, each a queue of cards with Approve / Reject / Edit, plus counts at the top (to review, live places, users). Approving a place sets `status='live'`, `checked_at=now`.

**Done when:** every item above works at phone, iPad and laptop sizes. A normal user typing `/admin` lands on Home. Admin APIs return 403 for non-admins.

### T13. Global pages and states

- **`app/not-found.tsx`:** a plate 'mee', "Page not found", **Back to Home**.
- **`app/error.tsx`:** "Something went wrong", **Try again** (`reset()`).
- **`loading.tsx`** for Home, Place and Map, using skeletons.
- **Favicon and app icon** from the bowl Logo. Add `manifest.json` (name MakanMana, theme `#FEDB71`, background `#FCFAF8`, icons 192 and 512) so "Add to Home Screen" works.
- **`<html lang="en">`**, the `viewport` meta with `viewport-fit=cover`, and `theme-color #FCFAF8`.
- All icon-only buttons have an `aria-label`. All images have an `alt` (decorative images use `alt=""`).
- Remove all `console.log` statements left in production code.

### T14. Responsive pass (every screen)

For each screen at **390×844, 834×1112, 1032×1376, 1376×1032, 1280×800**:
- [ ] `document.documentElement.scrollWidth === document.documentElement.clientWidth` (no sideways scroll)
- [ ] No visible scrollbar on any horizontal row
- [ ] Nothing cut off: buttons, plates, chips, logos, the AI button
- [ ] Phone: the bottom nav shows only on Home, Map, Ask, Saved and Profile, and content is never hidden behind it
- [ ] Tablet and laptop: TopBar, no bottom nav, content max 1280 (Place max 1100, forms max 560 to 640)
- [ ] Tap targets ≥ 44px, text contrast ≥ 4.5:1 (never white text on yellow)

### T15. Final acceptance (must all pass before you finish)

- [ ] **Location:** each user sees places around their own GPS or typed area. No hard-coded area. The denied state offers area search.
- [ ] **Trust:** default lists are verified only. There's no "not checked" text, and the proof text matches its source.
- [ ] **Images:** every place shows a logo or letter avatar and a food photo or cuisine plate. Chains show their logos.
- [ ] **Menu:** dishes with prices on Place pages, dish search works, and the price range shows on cards.
- [ ] **Map:** See on map opens the map on that exact restaurant with its preview card already open (no tap), the route draws, pins are clustered, there are no grey tiles and no 0.0 km.
- [ ] **Ask:** the model is used (not basic), filters are respected, follow-ups work, the off-topic reply works and the chips wrap.
- [ ] **Login and Sign up:** centred card, bowl logo, validation, `next` redirect, decorations behind.
- [ ] **Reviews and reports:** post, edit and delete work. Duplicate reports are blocked. The admin queue receives them.
- [ ] **Admin:** non-admins are redirected, and the APIs return 403.
- [ ] **Console:** no errors (including React #418 hydration) on Home, Place, Map, Ask, Login and Profile.
- [ ] **Lighthouse (mobile):** Performance ≥ 80, Accessibility ≥ 90, Best Practices ≥ 90.

Deploy (`npm run deploy`), then write `FIXES.md` with each task's status and anything that still needs work.
