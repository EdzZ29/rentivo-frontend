# Research: Landing Page (frontend 001)

Checked on 2026-11-27 against the installed Next.js 16.4.6 docs (`node_modules/next/dist/docs/`),
the npm registry, morphicons.com, and the backend contract (`../shared/contracts/openapi.yaml`
v0.4.0). No `NEEDS CLARIFICATION` items remain.

## R1. Component system: shadcn/ui

- **Decision**: initialize shadcn/ui (CLI `shadcn@4`) for Tailwind v4 + React 19 with
  `components.json` aliases into `src/components/ui` and `src/lib/utils`. Add only the components
  this page needs: `button`, `badge`, `skeleton`, `separator`, `sheet` (mobile menu), `input`,
  `label`. Map shadcn's semantic variables (`--background`, `--foreground`, `--primary`,
  `--primary-foreground`, `--muted`, `--muted-foreground`, `--border`, `--ring`, `--accent`,
  `--destructive`, `--radius`) to the Rentivo palette in `globals.css`, keeping the existing
  Rentivo tokens (`--color-navy`, `--color-primary`, …) as the source of truth.
- **Rationale**: constitution IV (shadcn/ui foundation, one button/input system). Components are
  copied into the repo, so later features restyle them centrally.
- **Native elements where they beat JS**: the hero search uses native `<input>`/`<select>` and a GET
  `<form>` (works without JavaScript, FR-010); the FAQ uses `<details>`/`<summary>` (readable and
  operable without JavaScript; accessible by default) styled to match — no Radix Accordion needed.
- **Dependencies added by shadcn**: `class-variance-authority`, `clsx`, `tailwind-merge`,
  `radix-ui`, `tw-animate-css` (sheet transitions; disabled under reduced motion).

## R2. Icons: Lucide + Morph Icons

- **Finding**: Morph Icons (`morphicons`, MIT, morphicons.com) is **not an icon set**; it animates
  morphing between SVG icons from a set such as Lucide (`import { MorphIcon } from
  'morphicons/react'` with icon data from the `lucide` package). Peer: React ≥ 18.
- **Decision**: **Lucide** (`lucide-react`, ISC) is the single icon set for every static icon
  (shadcn/ui's default, covers search, home, heart, calendar, map-pin, star, user, menu, x,
  chevrons, car, camera, building, shield-check, check…). **Morph Icons** is used only where an
  icon changes state — this page: the mobile menu button (menu ↔ x), using the `lucide` package's
  icon data so the style stays identical. Category icons map the API's `iconKey` to Lucide icons in
  one place (`src/components/brand/category-icon.tsx`) with a fallback icon.
- **Rationale**: master spec §12 asks for Morph Icons "where supported" and one consistent icon
  style; this satisfies both and resolves frontend constitution TODO(ICON_LIBRARY) (recorded via a
  PATCH amendment note in the plan's Complexity Tracking; constitution text updated in the polish
  phase).
- **Alternatives**: Tabler/Phosphor — fine, but Lucide is shadcn's default (no icon mixing).

## R3. Data access: typed server-side client from the shared contract

- **Decision**: generate TypeScript types from `../shared/contracts/openapi.yaml` with
  `openapi-typescript` (`npm run gen:api` → `src/lib/api/schema.d.ts`, committed). A small
  server-only client (`src/lib/api/client.ts`, `import 'server-only'`) wraps `fetch`: base URL
  from `API_URL` (server) falling back to `NEXT_PUBLIC_API_URL`, query serialization (including
  `attr[...]`), 5 s timeout via `AbortSignal.timeout`, JSON parsing, and Problem Details →
  `ApiError { status, code, traceId }`. Endpoint functions live in `src/services/catalog.ts`
  (`getPopularCategories`, `getFeaturedListings`, `getRecommendedListings`, `getRecentListings`,
  `getPopularLocations`, `getVerifiedProviders`) and return contract types.
- **Rationale**: constitution I — never redefine API shapes; the generated types *are* the
  contract. Server-only keeps the API address and any future tokens out of the browser bundle.
- **Alternatives**: hand-written types — drift risk; `openapi-fetch` — another runtime dependency
  for a handful of GETs.

## R4. Caching and rendering (Cache Components)

- **Decision**: each catalog function is a `'use cache'` function with a custom profile
  `cacheLife('catalog')` defined in `next.config.ts` (`stale: 60, revalidate: 60, expire: 3600`)
  — FR-017. Each data **section** is an async Server Component wrapped in `<Suspense>` with a
  skeleton fallback; it calls `await connection()` first so it renders at request time (never
  baked into the build), then reads the cached function inside `try/catch`, rendering its error
  state on failure. Errors are thrown out of the cache scope and are not cached, so the next
  request retries.
- **Rationale**: the static shell (header, hero, editorial sections, footer chrome) prerenders and
  is served instantly; data sections stream in (US3); an API outage during `next build` cannot be
  baked into the static HTML; repeated visits hit the 60 s cache.
- **Retry**: the section error state renders a small client `RetryButton` that calls
  `router.refresh()` (keeps scroll), plus a plain link fallback without JavaScript.
- **Alternatives**: page-level ISR — one failing request would fail the whole page; client-side
  fetching (TanStack Query) — slower first paint and more JavaScript for read-only content
  (TanStack Query stays for interactive client data in later features).

## R5. Images from the API (`/media`)

- **Decision**: `next.config.ts` → `images.remotePatterns` built from the API origin
  (`new URL('/media/**', apiOrigin)`), `qualities: [75]` (Next 16 default) and
  `images.dangerouslyAllowLocalIP` **only when the API host is `localhost`/`127.0.0.1`**
  (development), because Next 16 refuses to optimize images from local IPs by default. Cards use
  `<Image fill sizes="(min-width:1280px) 25vw, (min-width:768px) 33vw, 80vw">` inside a fixed
  aspect-ratio box (no layout shift), `object-contain` on a light background (white-background
  product photos), lazy by default; only the first featured card image uses `preload`.
  SVG illustrations from the API are rendered with `unoptimized` (Next never optimizes SVG).
- **Rationale**: FR-027, SC-001 (LCP/CLS), Next 16 security default.

## R6. Hero search form

- **Decision**: a Server Component `<form action="/rentals" method="get">` with native fields
  `q`, `category` (`<select>` from live categories, omitted if categories fail), `city`
  (`<input list>` + `<datalist>` from popular locations), `start`, `end` (`type="date"`, `min` =
  today). A tiny client enhancer validates `end > start` and strips empty params before
  navigating (FR-009); without JavaScript the browser submits the form as-is (FR-010) — empty
  params are tolerated by the browse page.
- **Rationale**: shareable URLs (master spec §8), progressive enhancement, minimal JavaScript.

## R7. Money, numbers, dates

- **Decision**: `src/lib/format.ts` — `formatMoney({amount, currency})` with
  `Intl.NumberFormat('en-PH', { style: 'currency', currency })`, whole pesos when `.00`
  ("₱1,800"), two decimals otherwise ("₱1,250.50"); parsing the decimal string by splitting, never
  through floating-point arithmetic for calculations (display only). `unitLabel(HOUR|DAY|WEEK|MONTH)`
  → "hour"/"day"/"week"/"month". Counts via `Intl.NumberFormat('en-PH')`. Unit-tested.
- **Rationale**: frontend constitution V; API sends decimal strings (contract §3).

## R8. Fonts, metadata, Open Graph

- **Decision**: keep Geist via `next/font/google` (already in the root layout). Page metadata in
  `src/app/(public)/page.tsx` (title, description, `openGraph`), and a static
  `opengraph-image.png` (1200×630, logo on navy, tagline) generated once from the logo with
  `sharp` and committed in `src/app/`. `lang="en"` already set.

## R9. Route structure

- **Decision**: move the home page into the `(public)` route group:
  `src/app/(public)/layout.tsx` (header + footer shell for all public pages),
  `src/app/(public)/page.tsx` (landing page). Add `src/app/not-found.tsx` (branded 404 with a way
  home) — links to not-yet-built pages land there (spec assumption). Sections live in
  `src/features/landing/` (one file per section), shared marketplace pieces in
  `src/components/marketplace/` (`ListingCard`, `ProviderCard`, `SectionHeader`,
  `SectionState`), layout in `src/components/layout/` (`SiteHeader`, `MobileMenu`, `SiteFooter`).
- **Rationale**: constitution II route groups and folders; the browse/detail features reuse the
  shell and cards.

## R10. Testing

- **Decision**:
  - **Unit/component**: Vitest 5 + `@vitejs/plugin-react` + Testing Library + jsdom for
    `format.ts`, the API client (Problem Details parsing, timeouts, query serialization), the
    search enhancer, `ListingCard`, `SectionState`, `CategoryIcon` fallback.
  - **End-to-end**: Playwright (`@playwright/test`, system Chrome channel — no browser download)
    against `next start` on port 3011 and the backend with demo data: content matches the API
    (SC-003), search submits the right URL (US1), mobile menu focus management (US5), FAQ keyboard
    (US4), API-down resilience by pointing the app at a closed port (SC-004),
    `@axe-core/playwright` with 0 serious/critical violations (SC-005), screenshots + no horizontal
    scroll at 320/360/768/1024/1280/1440 (SC-006).
  - **Performance**: a Playwright script with Chrome DevTools throttling (Fast 4G, 4× CPU) reading
    LCP/CLS via `PerformanceObserver` on the production build (SC-001), and a bundle check summing
    the route's client chunks from the build manifest (SC-007).
- **Rationale**: resolves frontend constitution TODO(TEST_RUNNER); tests the real API (no mocks of
  the backend in e2e, constitution I).

## R11. Brand color

- **Decision**: UI uses the Rentivo palette; the logo green `#65C298` appears only in the logo
  (owner decision pending, `sdd/design-references/brand.md`). The color is added as a token
  `--color-brand-mark` used by nothing but the logo, so switching to "accent" later is a token
  change.

## Packages to add

| Package | Kind | Why |
| --- | --- | --- |
| `class-variance-authority`, `clsx`, `tailwind-merge`, `radix-ui`, `tw-animate-css` | dep (via shadcn) | component system (R1) |
| `lucide-react` | dep | icon set (R2) |
| `morphicons`, `lucide` | dep | menu ↔ close morph (R2) |
| `server-only` | dep | keep API client off the client (R3) |
| `openapi-typescript` | dev | contract types (R3) |
| `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/dom`, `jsdom` | dev | unit/component tests (R10) |
| `@playwright/test`, `@axe-core/playwright` | dev | e2e, accessibility (R10) |

Not added: TanStack Query, Zustand, React Hook Form, Zod (no interactive client data or complex
forms on this page — they arrive with browse/auth features).

## R12. Measured results (2026-11-27)

Production build, `npm run perf` (360×640, DPR 2, 150 ms RTT / 1.6 Mbps / 4× CPU — stricter than
DevTools "Fast 4G"), backend demo data, warm 60 s catalog cache, median of 5 runs:

| Metric | Result | Budget |
| --- | --- | --- |
| LCP | 1,152 ms | ≤ 2,500 ms (SC-001) |
| CLS | 0 | ≤ 0.1 (SC-001) |
| Slowest input event while typing in search (INP proxy) | 48 ms | ≤ 200 ms (SC-001) |
| Page client JS, gzip, excluding framework/runtime chunks | 51.5 KB | ≤ 100 KB (SC-007) |

Accessibility: axe (WCAG 2.0–2.2 A/AA) reports 0 serious/critical violations at 360 and 1440 px
after raising `--color-canvas` to `#F8FAFC` (muted text on the old `#F5F6F8` was 4.4:1).

## R13. Typography refresh (Amendment 1)

- **Decision**: **Plus Jakarta Sans** (variable, `next/font/google`, Latin subset, `display:
  swap`) for all text, replacing Geist. Headings 600–800 weight with tight tracking; body 400–500.
- **Rationale**: modern geometric sans close to the reference's typeface; one family keeps
  constitution IV's single-family rule (amended to name it, constitution 2.1.0); self-hosted by
  `next/font`, so no layout shift and no third-party request.
- **Alternatives**: Manrope, Outfit, Inter Tight — all fine; Jakarta reads best at small sizes
  in the cards and has a distinctive display weight for the headline.

## R14. Motion (Amendment 1)

- **Decision**: CSS-only motion, no animation library:
  - hero entrance with `tw-animate-css` utilities (`animate-in slide-in-from-bottom fade-in`);
    the `<h1>` only slides (never starts transparent) so LCP is not delayed;
  - hero photo: a slow 1.08→1 settle-in zoom (revised; the floating vehicle was removed); rotating "verified" badge: slow spin;
  - scroll reveal: a tiny client `RevealObserver` (IntersectionObserver) adds `in-view` once
    per section, which then fades/slides in and stays fully visible. (A first version used
    `animation-timeline: view()`; it left a section at the bottom edge of a resting screen
    half-transparent — failing contrast — so it was replaced.) Content is hidden only after the
    observer runs, so it is always visible without JavaScript or with reduced motion;
  - home header: transparent over the hero photo, turning solid via `animation-timeline:
    scroll(root)` (only where supported and without reduced motion; otherwise solid);
  - hover/focus lift: `transform` + shadow transitions on cards and tiles; image zoom inside
    `overflow: hidden` frames.
  - Everything is disabled under `prefers-reduced-motion: reduce`.
- **Rationale**: almost no client JavaScript (< 1 KB, SC-007), compositor-only properties (`transform`,
  `opacity`) so no layout shift (SC-001 CLS), progressive enhancement.
- **Alternatives**: Motion/Framer Motion (~30 KB+ client JS, needs client components);
  IntersectionObserver reveal (JS, risks hiding content if JS fails).

## R15. Hero photo (Amendment 1, revised)

- **Decision** (owner request, 2026-11-27): the hero is a full-width photo instead of a floating
  vehicle on navy: `public/hero/el-nido.webp` — aerial view of El Nido, Palawan, by Eibner Saliba
  (https://unsplash.com/@zilch), photo https://unsplash.com/photos/3T9dDY0WqDI, **Unsplash License**
  (free for commercial use, no attribution required; credit kept here). Under a solid Deep Navy
  tint at 55% (no gradient) so white text stays ≥ 4.5:1 on the brightest sky. Loaded with
  `priority` and a blur placeholder; a slow 1.08→1 zoom on load (transform only, off under reduced
  motion). The rotating "Verified providers • Real rentals" badge stays (owner request).
- The earlier cut-out vehicle and its script were removed.

After Amendment 1 (Plus Jakarta Sans, navy hero panel with floating vehicle, category pills,
scroll reveal and hover motion), same method: LCP 1,260 ms, CLS 0, INP proxy 32 ms, page JS
51.7 KB gzip — motion added no client JavaScript. e2e 67/67, axe 0 serious/critical.

After the full-bleed photo hero (R15 revised; transparent header over the photo; IntersectionObserver
reveal): LCP 2,176 ms (the hero photo is now the LCP element — still within 2.5 s; next/image
serves a ~720 px WebP on phones), CLS 0 (a 0.045 shift from the headline re-wrapping on font swap
was found and removed), INP proxy 64 ms, page JS 52.0 KB gzip. e2e 69/69 (new: sections end fully
visible after reveal; axe now checks every section in its settled state).
