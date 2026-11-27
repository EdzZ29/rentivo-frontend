# Rentivo — web app

Next.js 16 frontend of **Rentivo** ("Rent More. Own Less."), a multi-vendor rental marketplace.
It reads the Rentivo REST API (`rentivo-backend`) through the shared contract in
`../shared/contracts/openapi.yaml`. Feature specs live in `specs/` (Spec Kit).

Delivered: **001-landing-page** — the home page on live catalog data, plus the shared foundation
(brand, shadcn/ui on Rentivo tokens, Lucide + Morph Icons, typed server-side API client, tests).

## Requirements

- Node.js 26, npm
- The backend running with demo data (see `../rentivo-backend/README.md`):
  `npm run migration:run && npm run demo:seed && npm run start:dev` → `http://localhost:4000`
- Google Chrome installed (Playwright uses the system Chrome; no browser download)

Ports: web `3001` (dev/start), API `4000`. Port `3000` is PostgreSQL — never use it for the apps.

## Setup

```bash
npm install
cp .env.example .env.local   # then adjust if your API is not on localhost:4000
npm run dev                  # http://localhost:3001
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Rentivo API base URL, e.g. `http://localhost:4000/api/v1` (also sets the allowed image origin at build time) |
| `API_URL` | Optional server-only override of the API address (read at runtime) |
| `NEXT_PUBLIC_SITE_URL` | Public site URL for metadata and social previews |
| `NEXT_PUBLIC_SOCIAL_*` | Official Facebook / Instagram / TikTok URLs for the footer (hidden when empty) |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm run build` / `npm start` | Develop, build, serve (port 3001) |
| `npm run lint` / `npm run typecheck` | ESLint, `tsc --noEmit` |
| `npm test` | Unit/component tests (Vitest + Testing Library) |
| `npm run test:e2e` | End-to-end (Playwright vs `next start` on :3011 + the API; set `E2E_API_URL` if the API is not on :4000). Run `npm run build` first. Includes accessibility (axe), 6 widths, and an API-down run |
| `npm run perf` | LCP / CLS / input delay on the production build with throttling + page JS budget (needs `API_URL`) |
| `npm run gen:api` | Regenerate `src/lib/api/schema.d.ts` after the shared contract changes |
| `node scripts/generate-og-image.mjs` | Regenerate the Open Graph image |

On Windows, run Vitest from a terminal whose current directory uses an upper-case drive letter
(`C:\…`); a lower-case `c:\…` working directory makes Vitest load twice and report "failed to
find the current suite".

## Structure

```text
src/
├── app/                    # routes: (public)/ layout + landing page, not-found, error pages, icons, OG image
├── components/
│   ├── ui/                 # shadcn/ui primitives (button, input, label, sheet, …) + native-select
│   ├── brand/              # logo, category icons (API iconKey → Lucide)
│   ├── layout/             # site header, mobile menu (Morph Icons), footer
│   ├── marketplace/        # listing card, provider card, section header/states
│   └── shared/             # retry button
├── features/landing/       # landing page sections + editorial content
├── lib/                    # api/ (server-only client, errors, generated types), format, utils
├── services/catalog.ts     # cached catalog reads ('use cache' + cacheLife('catalog'), 60 s)
└── config/site.ts          # site name, URLs, navigation
tests/unit/                 # Vitest
tests/e2e/                  # Playwright
scripts/                    # perf gate, OG image
```

## Conventions

- No API data in code: every rental, category, city and provider comes from the API. Shapes are
  the generated contract types (`src/lib/api/types.ts`), never hand-written.
- The API client is server-only (`import 'server-only'`); data sections render on the server
  inside `<Suspense>`, each with its own loading, empty and error state.
- Styling uses the tokens in `src/app/globals.css` only (Rentivo palette, no gradients); the logo
  green appears only in the logo.
- Accessibility: WCAG 2.2 AA; the e2e suite fails on serious/critical axe violations.
