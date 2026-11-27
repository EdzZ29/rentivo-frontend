---

description: "Task list for frontend 001-landing-page"
---

# Tasks: Landing Page

**Input**: Design documents from `specs/001-landing-page/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/ui-contract.md](contracts/ui-contract.md),
[quickstart.md](quickstart.md)

**Tests**: Required — SC-003…SC-007 are verified by automated tests, and frontend constitution VII
requires tests for logic and critical journeys. Write tests first within each story where they
exercise behaviour.

**Organization**: grouped by user story; paths relative to `rentivo-frontend/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on incomplete tasks)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Initialize shadcn/ui (`npx shadcn@4 init`) for Tailwind v4 with aliases `@/components`, `@/components/ui`, `@/lib/utils` in components.json; add components `button badge skeleton separator sheet input label` into src/components/ui/; record added dependencies (research R1)
- [X] T002 Map shadcn's semantic CSS variables to the Rentivo palette in src/app/globals.css (keep the existing `@theme` tokens as the source of truth; `--primary` = Royal Blue, `--ring` = Royal Blue, `--radius` matches `--radius-card`; no gradients; add `--color-brand-mark: #65c298` used only by the logo — research R11); remove any dark-mode block shadcn adds unless tokens-only
- [X] T003 [P] Install `lucide-react`, `morphicons`, `lucide`, `server-only`; dev `openapi-typescript`, `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/dom`, `jsdom`, `@playwright/test`, `@axe-core/playwright` (research table); add scripts `gen:api`, `test`, `test:e2e`, `perf`, `typecheck` to package.json
- [X] T004 [P] Add .env.example (`NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`, optional `API_URL`) and src/config/site.ts (name, tagline, description, public URL, nav links from contracts/ui-contract.md)
- [X] T005 Update next.config.ts: custom `cacheLife` profile `catalog` (stale 60, revalidate 60, expire 3600), `images.remotePatterns` from the API origin `/media/**`, `images.dangerouslyAllowLocalIP` only when the API host is localhost/127.0.0.1 (research R4, R5)
- [X] T006 [P] Configure Vitest in vitest.config.mts (jsdom, React plugin, `@` alias to src, `tests/unit/**`) and Playwright in playwright.config.ts (system Chrome channel, base URL `http://localhost:3011`, web server `next start -p 3011`, projects for mobile 360×640 and desktop 1440×900)

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: no user story can start until this phase is complete

- [X] T007 Generate contract types `src/lib/api/schema.d.ts` with `npm run gen:api` from ../shared/contracts/openapi.yaml and add src/lib/api/types.ts exporting aliases (`ListingCard`, `Category`, `ProviderProfile`, `PopularLocation`, `Money`, `ProblemDetails`) — data-model.md "Catalog data"
- [X] T008 Write unit tests for the API client in tests/unit/api-client.spec.ts: base URL resolution (API_URL over NEXT_PUBLIC_API_URL), query serialization incl. `attr[...]` and omitted undefined values, JSON success, Problem Details → `ApiError{status,code,traceId}`, non-JSON error bodies, network failure and 5 s timeout → `ApiError{code:'NETWORK_ERROR'}`
- [X] T009 Implement src/lib/api/errors.ts (`ApiError`) and src/lib/api/client.ts (`import 'server-only'`; `apiGet<T>(path, query?)` with `AbortSignal.timeout(5000)`, server-side logging of `code`/`traceId` without the URL) to pass T008 (research R3)
- [X] T010 Write unit tests for formatters in tests/unit/format.spec.ts: `formatMoney` ("1800.00"→"₱1,800", "1250.50"→"₱1,250.50", "38000.00"→"₱38,000"), `unitLabel` (HOUR/DAY/WEEK/MONTH), `formatCount`, `initials` (data-model.md "Display rules")
- [X] T011 Implement src/lib/format.ts to pass T010 (research R7)
- [X] T012 Implement src/services/catalog.ts: `'use cache'` + `cacheLife('catalog')` functions `getPopularCategories(limit)`, `getCategories()`, `getFeaturedListings(limit)`, `getRecommendedListings(limit)`, `getRecentListings(limit)`, `getPopularLocations(limit)`, `getVerifiedProviders(limit)` returning contract types (data-model.md "Catalog data"; research R4)
- [X] T013 [P] Implement src/components/brand/category-icon.tsx (`iconKey` → Lucide icon map for the 16 categories' keys `car scooter home bed building device laptop camera tool sofa sport speaker party music boat box` plus `truck`; fallback icon) with tests in tests/unit/category-icon.spec.tsx
- [X] T014 [P] Implement src/components/marketplace/section-header.tsx, src/components/marketplace/section-state.tsx and src/components/shared/retry-button.tsx (client, `router.refresh()`, plus a no-JS link); error state uses `role="alert"`, skeleton wrappers use `aria-busy="true"` with a visually hidden `role="status"` label — with tests asserting these roles in tests/unit/section-state.spec.tsx (contracts/ui-contract.md "Reusable components")
- [X] T015 Create the `(public)` route group: move the home page to src/app/(public)/page.tsx, add src/app/(public)/layout.tsx (header slot, `<main id="main">`, footer slot, skip link to main) and remove the old src/app/page.tsx (research R9)

**Checkpoint**: contract types, API client, catalog service, formatters, shell layout and test runners ready.

---

## Phase 3: User Story 1 — Understand Rentivo and start a search (Priority: P1) 🎯 MVP

**Goal**: header, hero with headline and working search to `/rentals`.

**Independent Test**: quickstart scenarios 1–3, 10.

### Tests for User Story 1 ⚠️

- [X] T016 [P] [US1] Unit tests for the search enhancer in tests/unit/search-enhancer.spec.tsx: strips empty params, rejects end ≤ start with an inline message linked via `aria-describedby`, rejects past start, builds `/rentals?…` (data-model.md "Search request")
- [X] T017 [P] [US1] E2E in tests/e2e/landing-search.spec.ts: headline, value statement and search visible without scrolling at 360×640 and 1440×900; submitting keyword/category/city/dates navigates to the expected `/rentals?…` URL; empty submit goes to `/rentals`; invalid dates show an error and stay; with JavaScript disabled the form still submits; a search starts in ≤ 3 interactions (focus keyword → type → Enter reaches `/rentals?q=…`, SC-002); `/nope` shows the branded 404 with a link home

### Implementation for User Story 1

- [X] T018 [P] [US1] Implement src/components/layout/site-header.tsx (sticky, logo, nav links from src/config/site.ts, Log in / Sign up buttons) and src/components/layout/mobile-menu.tsx (client; shadcn Sheet; `MorphIcon` menu↔x using `lucide` icon data; focus management, Escape, closes on navigation); render `SiteHeader` in src/app/(public)/layout.tsx — FR-006, FR-007
- [X] T019 [US1] Implement src/features/landing/hero.tsx and src/features/landing/hero-search.tsx (GET form to `/rentals`, native inputs with visible labels, category `<select>` from `getCategories()` hidden on failure, city `<datalist>` from popular locations, `maxLength` 100 on `q` and 80 on `city` per data-model.md "Search request", `min` date today); render `Hero` in src/app/(public)/page.tsx and src/features/landing/search-enhancer.tsx (client) to pass T016 — FR-008, FR-009, FR-010
- [X] T020 [US1] Add hero trust numbers (total rentals from categories, number of cities) rendered inside the hero's own `<Suspense>` boundary (calls `await connection()` before reading the cached service) and hidden on failure — FR-008
- [X] T021 [P] [US1] Implement src/app/not-found.tsx (branded 404 with logo and "Back to home")
- [X] T022 [P] [US1] Add page metadata in src/app/(public)/page.tsx (title, description, Open Graph) and generate src/app/opengraph-image.png (1200×630, logo on navy, tagline) with sharp — FR-024, research R8

**Checkpoint**: a visitor can understand Rentivo and start a search.

---

## Phase 4: User Story 2 — Discover rentals from live catalog data (Priority: P1)

**Goal**: popular categories, featured/recommended/recent rails, locations, verified providers — all from the API.

**Independent Test**: quickstart scenarios 4–5.

### Tests for User Story 2 ⚠️

- [X] T023 [P] [US2] Component tests in tests/unit/listing-card.spec.tsx: renders image alt, rating "4.7 (109)" or "New" for 0 reviews, title, subtitle, "Banilad, Cebu City", "₱1,800 / day", badges Featured/Last unit only, links to `/rentals/<slug>`; long titles truncate but keep the full accessible name; an image load error shows a same-size neutral placeholder (data-model.md "Display rules")
- [X] T024 [P] [US2] Component tests in tests/unit/provider-card.spec.tsx: initials without avatar, verified mark, type label, counts and rating, link to `/providers/<slug>`
- [X] T025 [P] [US2] E2E in tests/e2e/landing-content.spec.ts: every section's items, order, counts and prices equal the backend responses fetched in the test (`/categories?sort=popular&limit=8`, `/listings/featured|recommended|recent?limit=8`, `/locations?limit=6`, `/providers?verifiedOnly=true&limit=8`) — SC-003; links target `/rentals?category=`, `/rentals?city=`, `/rentals/<slug>`, `/providers/<slug>`

### Implementation for User Story 2

- [X] T026 [P] [US2] Implement src/components/marketplace/listing-card.tsx (`ListingCard`, `ListingCardSkeleton`; `next/image` fill in a fixed aspect box, `object-contain` on light background, `sizes`, `unoptimized` for SVG, optional `preload`, `onError` → same-size neutral placeholder in a small client image wrapper) to pass T023 — FR-013, FR-027
- [X] T027 [P] [US2] Implement src/components/marketplace/provider-card.tsx to pass T024 — FR-015
- [X] T028 [US2] Implement src/features/landing/popular-categories.tsx (up to 8 with count > 0, `CategoryIcon`, links; exported inside `<Suspense>` with its skeleton and `await connection()` so it renders per request, never at build) — FR-011
- [X] T029 [US2] Implement src/features/landing/listing-rail.tsx used three times (featured, recommended, recent) with "See all" links per contracts/ui-contract.md; horizontal scroll with snap on small screens, grid on large; first featured image preloaded; same Suspense + skeleton + `connection()` pattern — FR-012
- [X] T030 [P] [US2] Implement src/features/landing/popular-locations.tsx (cities with counts, links; Suspense + skeleton + `connection()`) — FR-014
- [X] T031 [P] [US2] Implement src/features/landing/verified-providers.tsx (Suspense + skeleton + `connection()`) — FR-015
- [X] T032 [US2] Compose sections in src/app/(public)/page.tsx in the master-spec order with section ids and headings in order

**Checkpoint**: the landing page shows the live catalog.

---

## Phase 5: User Story 3 — Usable when data is slow or unavailable (Priority: P1)

**Goal**: per-section streaming skeletons, empty and error states with retry; no page-level failure.

**Independent Test**: quickstart scenarios 6–7.

### Tests for User Story 3 ⚠️

- [X] T033 [P] [US3] E2E in tests/e2e/resilience.spec.ts: start a second `next start` (port 3012) with `API_URL` pointing at a closed port; hero, search (without category field), editorial sections and footer render; each core data section shows "We couldn't load …" with Try again; no error overlay/500 — SC-004
- [X] T034 [P] [US3] Unit test in tests/unit/sections.spec.tsx: a data section given a rejected service call renders `SectionState kind="error"`; given an empty list renders the empty note or nothing per the ui-contract table

### Implementation for User Story 3

- [X] T035 [US3] In every data section (src/features/landing/*.tsx, footer categories) catch **any** thrown error from the cached service (log `code`/`traceId` when it is an `ApiError`; failures are never cached) and render `SectionState` or hide the section per the ui-contract table; empty lists follow the same table — FR-016, research R4
- [X] T052 [US3] Add src/app/(public)/error.tsx (client; branded message, "Try again" → `reset()`, link home; no error details shown) and src/app/global-error.tsx (own `<html>/<body>`, same message) — constitution V
- [X] T036 [US3] Make skeletons share the final card/tile/chip dimensions (shared size classes in src/components/marketplace/listing-card.tsx and section components) so CLS stays ≤ 0.1 as measured by T047

**Checkpoint**: an API outage degrades sections, not the page.

---

## Phase 6: User Story 4 — How Rentivo works and why to join (Priority: P2)

**Goal**: editorial sections.

**Independent Test**: quickstart scenario 8.

- [X] T037 [P] [US4] Write editorial content in src/features/landing/content.ts (4 steps, ≥ 4 owner benefits, affiliate copy, 3 early-user stories without ratings, ≥ 6 FAQ, footer link groups) — FR-018…FR-022
- [X] T038 [P] [US4] Implement src/features/landing/how-it-works.tsx (`id="how-it-works"`, numbered steps with Lucide icons) and src/features/landing/owner-benefits.tsx (benefits + "Become a provider" → `/become-a-provider`)
- [X] T039 [P] [US4] Implement src/features/landing/affiliate-promo.tsx ("Join the affiliate program" → `/affiliates`) and src/features/landing/testimonials.tsx (labelled "Stories from early users")
- [X] T040 [US4] Implement src/features/landing/faq.tsx with native `<details>/<summary>` styled as an accordion (`id="faq"`, keyboard and screen-reader friendly, chevron rotates, reduced motion)
- [X] T041 [P] [US4] E2E in tests/e2e/landing-editorial.spec.ts: 4 steps, ≥ 4 benefits, CTA targets, testimonials have no star ratings, FAQ items open/close with Enter/Space and expose expanded state

---

## Phase 7: User Story 5 — Navigation on any screen size (Priority: P2)

**Goal**: sticky header, mobile menu, footer.

**Independent Test**: quickstart scenario 9.

- [X] T042 [US5] Implement src/components/layout/site-footer.tsx (logo + tagline, top categories from `getPopularCategories` in its own Suspense and hidden on failure, company/support/legal/social links, current year); render `SiteFooter` in src/app/(public)/layout.tsx — FR-023
- [X] T043 [US5] Add `scroll-margin-top` for anchored sections under the sticky header and ensure focused elements are never hidden behind it (src/app/globals.css)
- [X] T044 [P] [US5] E2E in tests/e2e/landing-navigation.spec.ts: header stays visible on scroll; at 375 px the menu opens, traps focus, closes on Escape and returns focus; every header/footer link target matches contracts/ui-contract.md

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T045 [P] Accessibility gate in tests/e2e/a11y.spec.ts with `@axe-core/playwright` on `/` (mobile + desktop) with tags `wcag2a, wcag2aa, wcag21aa, wcag22aa` (includes 24×24 target size): 0 serious/critical violations; heading order and landmarks asserted — SC-005, FR-025
- [X] T046 [P] Responsive gate in tests/e2e/responsive.spec.ts: at 320, 360, 768, 1024, 1280, 1440 px no horizontal page scroll, no clipped text in cards; full-page screenshots saved as artifacts — SC-006, FR-026
- [X] T047 Write scripts/perf-landing.mjs: on `next start` (production build) with Fast-4G + 4× CPU throttling, collect LCP, CLS and an interaction delay for the search field over 5 runs; sum the route's client JS (gzip) from the build output excluding framework chunks; fail if LCP > 2.5 s, CLS > 0.1, INP proxy > 200 ms or JS > 100 KB — SC-001, SC-007; record results in research.md
- [X] T048 [P] Amend the frontend constitution (PATCH 2.0.1): resolve TODO(ICON_LIBRARY) (Lucide + Morph Icons morph layer) and TODO(TEST_RUNNER) (Vitest + Playwright) in .specify/memory/constitution.md; update sdd/design-references/brand.md if anything changed
- [X] T049 [P] Update README.md (setup with backend, env, scripts, structure, tests) and remove unused starter assets in public/ (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) after confirming nothing references them
- [X] T050 Run quality gates and fix failures: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`, `npm run test:e2e`, `npm run perf`
- [X] T051 Run quickstart.md scenarios 1–10 against the production server with the backend demo data (incl. two loads within 60 s producing one backend catalog request per operation — FR-017), review screenshots at mobile and desktop, and write the stage report

---

## Dependencies & Execution Order

- Setup → Foundational → stories. T002 after T001; T007 after T003; T009 after T008; T011 after T010; T012 after T007 and T009.
- **US1** first (shell + hero). **US2** after Foundational (cards and sections); its page composition (T032) after T018–T019. **US3** adds error/empty handling to US2 sections (after T028–T031); T052 is independent. **US4** is independent of the API (after T015). **US5** footer after T012.
- Polish after all stories.

### Parallel Opportunities

- Setup: T003, T004, T006 together after T001.
- Foundational: T013, T014 alongside T008–T012.
- US1: T016, T017 together; T018, T021, T022 together.
- US2: T023–T025 together; T026, T027, T030, T031 together.
- US4: T037–T039 together, independent of US2/US3.

## Implementation Strategy

1. Setup + Foundational.
2. **MVP = US1**: header, hero and working search.
3. US2 live discovery → US3 resilience → US4 editorial → US5 navigation/footer.
4. Polish: accessibility, responsive, performance gates, docs.

## Notes

- data-model.md defines view rules (not persisted entities); tasks cite its sections.
- Backend must run with demo data for e2e tests (quickstart prerequisites).
- Commit only when the project owner asks.

---

## Phase 9: Amendment 1 — Modern visual refresh

- [X] T053 Save the reference image and write sdd/design-references/landing-modern.md (layout, type, motion notes); amend the frontend constitution to 2.1.0 (font family named: Plus Jakarta Sans; subtle motion allowed with reduced-motion off-switch)
- [X] T054 Switch the font to Plus Jakarta Sans in src/app/layout.tsx and the `--font-sans` token; refresh the type scale and radius/shadow tokens in src/app/globals.css; add motion utilities (`float`, `spin-slow`, `.reveal` with `animation-timeline: view()` in `@supports`, reduced-motion off) — FR-028, FR-031, research R13/R14
- [X] T055 Generate public/hero/hero-car.webp with scripts/cutout-hero-car.mjs (research R15)
- [X] T056 Rebuild src/features/landing/hero.tsx as the rounded navy panel with entrance motion, floating vehicle and rotating verified badge; rebuild the search card (src/features/landing/search-enhancer.tsx, hero-search.tsx) with category radio pills from live categories (All first, horizontal scroll, no-JS), icon fields, overlapping the panel — FR-029
- [X] T057 Restyle src/components/marketplace/listing-card.tsx, provider-card.tsx, section-header.tsx and the landing sections (larger headings with eyebrows, rounded image tiles, hover lift and image zoom, `.reveal` on sections); header gets a translucent blurred background — FR-030, FR-031
- [X] T058 Update unit and e2e tests for the category pills (radio group) and the new layout; keep every existing assertion of content, links, first-screen visibility, axe, widths and API-down behaviour
- [X] T059 Re-run lint, typecheck, unit, build, e2e and `npm run perf`; record results in research.md R12; review screenshots at 360 and 1440 px against the reference

- [X] T060 Replace the floating vehicle with a full-width hero photo (El Nido, Unsplash License, research R15 revised) under a solid navy tint; keep the rotating "Verified providers" badge (also on phones); remove the cut-out vehicle asset and script — FR-029 (revised)
- [X] T061 Full-bleed hero photo with the header transparent over it (solid after 160 px of scroll, CSS only, solid fallback); replace scroll-timeline reveal with an IntersectionObserver reveal that never leaves content half-faded; fix badge text fitting the circle; e2e checks for fully revealed sections — FR-029, FR-031
