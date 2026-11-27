# Implementation Plan: Landing Page

**Branch**: `001-landing-page` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-landing-page/spec.md`

## Summary

Build the real Rentivo home page (`/`) and the frontend foundation it needs, on the live backend
catalog (contract v0.4.0) — no frontend sample data. A prerendered shell (header, hero with a
progressive-enhancement search form, how it works, owner benefits, affiliate promo,
testimonials, FAQ, footer) streams in six data sections rendered per request from a 60-second
server cache, each with its own skeleton, empty and error state. Foundation: shadcn/ui mapped to
the Rentivo palette, Lucide icons (+ Morph Icons for the menu morph), a typed server-only API
client generated from the shared contract, `next/image` for API media, Vitest + Playwright test
setup. Decisions: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19.3, Next.js 16.4 (App Router, Cache
Components, Turbopack), Node 26

**Primary Dependencies**: Tailwind CSS 4.3, shadcn/ui (CLI 4) + `radix-ui`,
`class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`; `lucide-react`;
`morphicons` + `lucide`; `server-only`; dev: `openapi-typescript`, Vitest 5, Testing Library,
jsdom, Playwright, axe

**Storage**: none (reads the backend API; 60 s server cache via `use cache` + `cacheLife`)

**Testing**: Vitest (unit/component), Playwright (e2e against `next start` + backend demo data,
axe, multi-width screenshots, API-down), performance script (LCP/CLS, JS budget)

**Target Platform**: modern evergreen browsers, mobile first (≥ 320 px)

**Project Type**: web application (frontend of a separate REST API)

**Performance Goals**: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 on Fast 4G + 4× CPU (SC-001); page
client JS ≤ 100 KB gzip excluding framework (SC-007)

**Constraints**: no gradients; logo green only in the logo; no API data in code; tokens never in
client JS; works without JavaScript for links, cards, search

**Scale/Scope**: 1 page (+ 404, OG image), ~25 components, 6 API operations

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre | Post-design |
| --- | --- | --- | --- |
| I. Contract consumer | Every API call maps to the shared contract; no invented endpoints/fields | PASS | PASS — 6 operations of v0.4.0; types generated from the contract; backend dependency declared in [contracts/ui-contract.md](contracts/ui-contract.md) |
| II. App Router architecture | Server/client split stated; `src/` layout; route groups | PASS | PASS — Server Components everywhere except `MobileMenu`, `RetryButton`, search enhancer; `(public)` group |
| III. Auth & role-aware UI | Role checks per route | PASS | PASS — public page, no session reads; Log in / Sign up are links only |
| IV. Design system | shadcn/ui, tokens, one icon set, palette, no gradients | PASS | PASS — shadcn variables mapped to Rentivo tokens; Lucide only (+ morph layer); TODO(ICON_LIBRARY) resolved |
| V. Forms & four states | Loading/empty/error/success per view; form validation | PASS | PASS — per-section states table in ui-contract; search validation (dates); no Zod needed for a 5-field GET form (constitution allows; Zod arrives with complex forms) |
| VI. Accessibility & responsive | WCAG 2.2 AA criteria; 320 px | PASS | PASS — landmarks, native details/summary, focus-managed menu, axe gate, width screenshots |
| VII. Performance, testing, simplicity | Measured CWV; tests; justified deps | PASS | PASS — perf script + Playwright; TODO(TEST_RUNNER) resolved; deps justified below |

No violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-landing-page/
├── plan.md · research.md · data-model.md · quickstart.md
├── contracts/ui-contract.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (`rentivo-frontend/`)

```text
src/
├── app/
│   ├── layout.tsx                       # root: Geist, globals, metadata base (exists)
│   ├── globals.css                      # Rentivo tokens + shadcn variable mapping
│   ├── icon.png · apple-icon.png · favicon.ico   (exist)
│   ├── opengraph-image.png              # 1200×630 brand preview
│   ├── not-found.tsx                    # branded 404
│   ├── global-error.tsx                 # last-resort error page (root layout failure)
│   └── (public)/
│       ├── error.tsx                    # branded route error with "Try again" (constitution V)
│       ├── layout.tsx                   # SiteHeader + main + SiteFooter
│       └── page.tsx                     # landing page composition + metadata
├── components/
│   ├── ui/                              # shadcn: button, badge, skeleton, separator, sheet, input, label
│   ├── brand/                           # logo.tsx (exists), category-icon.tsx
│   ├── layout/                          # site-header.tsx, mobile-menu.tsx, site-footer.tsx, nav-links.ts
│   ├── marketplace/                     # listing-card.tsx, provider-card.tsx, section-header.tsx, section-state.tsx
│   └── shared/                          # retry-button.tsx
├── features/landing/
│   ├── content.ts                       # editorial content (steps, benefits, testimonials, FAQ, footer links)
│   ├── hero.tsx · hero-search.tsx · search-enhancer.tsx (client)
│   ├── popular-categories.tsx · listing-rail.tsx (featured/recommended/recent)
│   ├── popular-locations.tsx · verified-providers.tsx
│   ├── how-it-works.tsx · owner-benefits.tsx · affiliate-promo.tsx · testimonials.tsx · faq.tsx
├── lib/
│   ├── api/ client.ts · errors.ts · schema.d.ts (generated) · types.ts (aliases of contract schemas)
│   ├── format.ts                        # money, units, counts, initials
│   └── utils.ts                         # cn() (shadcn)
├── services/catalog.ts                  # 'use cache' + cacheLife('catalog') reads
└── config/site.ts                       # site name, tagline, URLs, nav links
tests/
├── unit/ (vitest)                       # format, api client, search enhancer, cards, states
└── e2e/ (playwright)                    # landing-{search,content,editorial,navigation}, resilience, a11y, responsive
scripts/perf-landing.mjs                 # LCP/CLS + JS budget
next.config.ts                           # cacheLife 'catalog', images (remotePatterns, local-IP in dev)
components.json · vitest.config.mts · playwright.config.ts · .env.example
```

**Structure Decision**: constitution II layout. The `(public)` group owns the header/footer shell
reused by browse, detail and provider pages. Page sections live in `features/landing`; anything a
later page needs (cards, section states, header/footer, icons, API client, formatters) lives in
`components/` and `lib/`.

## Delivery Order (input for `/speckit-tasks`)

1. Dependencies, shadcn init + token mapping, Lucide/morphicons, env, next.config (cache profile,
   images), contract type generation, API client + catalog service, formatters, test setup
2. US1: shell (header, mobile menu, footer), hero + search (+ enhancer), 404, metadata/OG
3. US2: listing card, provider card, category icon, data sections
4. US3: per-section Suspense/skeleton/empty/error + retry
5. US4: editorial sections (how it works, owners, affiliate, testimonials, FAQ)
6. US5: navigation polish (anchors, focus, sticky header offsets), footer categories
7. Polish: axe, widths, perf, bundle budget, constitution TODOs resolved, README

## Complexity Tracking

| Item | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| `morphicons` + `lucide` (in addition to `lucide-react`) | Master spec asks for Morph Icons; used only for the menu ↔ close morph | Static icon swap would drop the requested library entirely |
| Generated contract types (`openapi-typescript`) | Constitution I: never redefine API shapes | Hand-written types drift from the backend |
| Native GET search form + small client enhancer instead of React Hook Form + Zod (constitution V) | FR-010 requires the search to submit without JavaScript; 5 optional fields with two date rules | React Hook Form needs client JS to submit; Zod adds bundle weight for two checks the enhancer does directly |
| Per-request data sections with a 60 s data cache | Outage at build time must not be baked into static HTML; FR-016/FR-017 | Fully static page would serve stale or broken sections until the next build |
