<!--
Sync Impact Report (2.1.0, MINOR — 2026-11-27, frontend 001 Amendment 1)
- IV. Design System: the single font family is now Plus Jakarta Sans (was "Inter or Geist");
  subtle, purposeful motion is allowed (entrance, reveal on scroll, hover lift) with CSS
  transforms/opacity only, never hiding main content, and fully disabled under
  prefers-reduced-motion. Design reference: ../sdd/design-references/landing-modern.md.

Previous report (2.0.1, PATCH — 2026-11-27, feature 001-landing-page)
- Resolved TODO(ICON_LIBRARY): Morph Icons (morphicons) is an animation layer that morphs icons
  from an icon set, not an icon set itself. Lucide (lucide-react; icon data from `lucide` for
  Morph Icons) is the single icon set; Morph Icons is used only where an icon changes state.
- Resolved TODO(TEST_RUNNER): Vitest + Testing Library (unit/component) and Playwright with
  @axe-core/playwright (end-to-end, accessibility) — see specs/001-landing-page/research.md R10.
- No principle meaning changed; templates unaffected.

Previous report (2.0.0):
- Version change: 1.0.0 → 2.0.0 (MAJOR: principles redefined to match the Rentivo master
  specification)
- Modified principles:
  - I. Contract-Consumer Integration — client-side data access via TanStack Query allowed through
    the same typed API layer
  - II. Next.js App Router Architecture (REDEFINED: `src/` layout, feature folders, route groups
    for every role area, client-state rules)
  - III. Secure Auth & Role-Aware UI (REDEFINED: multi-role accounts, business-scoped roles,
    affiliate area)
  - IV. Design System & Consistent UI (REDEFINED: shadcn/ui foundation, Rare UI blocks, single
    icon set, fixed palette, no gradients, Inter/Geist; dark theme no longer mandatory)
  - V. Forms, Loading & Error States — React Hook Form + Zod; money as decimal strings
  - VII. Tested, Simple Code → VII. Performance, Testing & Simplicity (expanded)
- Added sections: none (all changes folded into existing principles)
- Removed sections: none
- Templates reviewed (read at runtime, not modified): plan-template.md, spec-template.md,
  tasks-template.md, checklist-template.md — no edits required
- Shared contract impact: ../shared/contracts/api-conventions.md bumped to 2.0.0
- Deferred TODOs:
  - TODO(ICON_LIBRARY): confirm Morph Icons ships a usable React/SVG distribution during the
    design-system feature; otherwise record the single fallback icon set in that plan
  - TODO(TEST_RUNNER): frontend unit/component and E2E runners are selected in the first plan
    that adds tests
-->

# Rentivo Web Constitution

Rentivo ("Rent More. Own Less.") is a multi-vendor rental marketplace SaaS. This constitution
governs `rentivo-frontend`, the Next.js web app. Its sibling `rentivo-backend` (NestJS API) has
its own constitution; both are bound by the shared contract in `../shared/contracts/`.

## Core Principles

### I. Contract-Consumer Integration

- The frontend consumes the API defined in `../shared/contracts/` (`api-conventions.md` +
  `openapi.yaml`). Plans MUST reference endpoints and schemas from there and MUST NOT redefine
  or invent endpoints, fields, roles, or error codes.
- If a feature needs an endpoint that is not in the contract yet, the spec MUST declare a
  dependency on a backend feature (e.g. "depends on backend 003-bookings") instead of mocking an
  imagined API. A feature's `specs/NNN-feature/contracts/` describes UI contracts (routes,
  component props, states), not new API shapes.
- All API access goes through one typed API client in `src/lib/api/`, which handles base URL
  (`NEXT_PUBLIC_API_URL` / server config), auth, Problem Details parsing, and the single token
  refresh retry on `401`. Client-side server state uses TanStack Query built on that client.
- Error handling switches on the Problem Details `code`, never on human-readable text.
- The frontend never computes authoritative prices, availability, commissions or permissions; it
  displays what the API returns.

Rationale: the backend owns the API; the frontend stays correct by never diverging from it.

### II. Next.js App Router Architecture

- This is Next.js 16 with the App Router. Before writing code, read the relevant guide in
  `node_modules/next/dist/docs/` and heed deprecations (e.g. `middleware` is now `proxy`).
- Source lives in `src/`: `app/` (route groups `(public)`, `(auth)`, `(customer)`, `(owner)`,
  `(business)`, `(affiliate)` and `admin/`, each with its own `layout.tsx`), `components/`
  (`ui/`, `layout/`, `marketplace/`, `dashboard/`, `forms/`, `shared/`), `features/<domain>/`,
  `hooks/`, `lib/`, `services/`, `stores/`, `types/`, `config/`.
- Server Components by default. `"use client"` only for interactivity, pushed to the smallest
  leaf component. Data needed for first paint is fetched on the server.
- Global client state (Zustand) is used only when state is truly shared across distant client
  components; server data is never duplicated into a store.
- Search and filter state lives in URL search params so results are shareable.

### III. Secure Auth & Role-Aware UI

- Auth follows `api-conventions.md` §4. Tokens are kept only in `httpOnly`, `Secure` cookies (or
  server-side session); never in `localStorage`, `sessionStorage`, or readable client state.
- One account can hold several roles (`CUSTOMER`, `PROVIDER`, `AFFILIATE`, `ADMIN`) and business
  memberships. Navigation offers every area the session is entitled to; each role segment MUST
  check the session and role/permission on the server (layout / data access layer / `proxy`)
  and use `unauthorized()` / `forbidden()` / redirects appropriately.
- Hiding UI is a UX convenience, not security; the API remains the authority.
- Sensitive data is never passed to Client Components beyond what they render.

### IV. Design System & Consistent UI

- Styling uses Tailwind CSS v4 with tokens defined once in `src/app/globals.css` (`@theme`).
  Components use tokens, never ad-hoc hex values. The palette is fixed: Deep Navy `#14213D`,
  Royal Blue `#2563EB` (primary), Light Blue `#EFF6FF`, White `#FFFFFF`, Dark Text `#172033`,
  Muted Text `#64748B`, Border `#E2E8F0`, plus one green (success), amber (warning), red (error)
  and neutral gray scale.
- **No gradients** (colors or backgrounds), no excessive shadows, no decorative clutter.
  Motion is subtle and purposeful (entrance, reveal on scroll, hover/focus lift, state morphs),
  uses only transform/opacity, never hides or delays main content, and is fully off under
  `prefers-reduced-motion: reduce`. Solid colors, subtle shadows, rounded cards, clear hierarchy.
- shadcn/ui is the foundational component system; primitives live in `src/components/ui/` and
  are reused instead of one-off variants (one Button system, one Input system, etc.).
- Rare UI blocks MAY be adapted for marketing/landing sections, rewritten to use the tokens and
  shadcn primitives. Library APIs are taken from their official documentation, never assumed.
- Exactly one icon set is used across the app: **Lucide** (`lucide-react`). Icon state changes
  (e.g. menu ↔ close) MAY animate with **Morph Icons** (`morphicons`), using Lucide icon data from
  the `lucide` package so the style stays identical. Brand logos are not drawn with icons.
- Typography uses one font family, **Plus Jakarta Sans** via `next/font`, with a defined scale for
  headings, body, buttons, forms, tables and statistics.
- Light theme is required; a dark theme MAY be added later through tokens only.
- Copy uses the shared domain terms (listing, booking, provider, business, customer, affiliate)
  consistent with the API.

### V. Forms, Loading & Error States

- Forms use React Hook Form with Zod schemas mirroring the contract's rules for immediate field
  feedback; server-returned `422` `errors[]` are mapped back to matching fields.
- Every data-dependent view MUST define four states in its spec and implementation: loading
  (skeleton/`loading.tsx`/Suspense), empty, error (`error.tsx` with retry), and success.
- Submissions show pending state, prevent double submit, and send an `Idempotency-Key` for
  booking/payment creation.
- Dates are displayed in the user's locale/time zone but sent in contract formats; money arrives
  as a decimal string + currency and is formatted with `Intl.NumberFormat` (default `en-PH`,
  `PHP`), never converted through floating-point arithmetic for calculations.

### VI. Accessibility & Responsive Design

- WCAG 2.2 AA is the minimum: semantic HTML, labelled form controls, visible focus, full
  keyboard operation, sufficient contrast, `aria-live` for async status and errors, alt text for
  listing images.
- Mobile-first responsive layouts that work from 320px width up (mobile, tablet, laptop,
  desktop) with no horizontal page scrolling; dashboards and tables adapt to small screens;
  touch targets at least 24×24 CSS px.

### VII. Performance, Testing & Simplicity

- Images use `next/image` with responsive sizes; fonts use `next/font`; heavy client-only
  components use dynamic imports; lists are paginated; search input is debounced; no duplicate
  fetches or effect-driven data loading where server fetching or TanStack Query caching applies.
- Core Web Vitals and bundle size are measured; regressions are defects.
- TypeScript strict; no `any`. ESLint and `tsc --noEmit` pass.
- Behaviour with logic (API client, auth guards, form schemas, stores) is covered by tests;
  critical user journeys (sign in, search and book a rental, provider manages a listing, admin
  action) get end-to-end tests. Runners: Vitest + Testing Library (unit/component, `npm test`),
  Playwright + @axe-core/playwright (end-to-end and accessibility, `npm run test:e2e`).
- Start with the simplest design that satisfies the spec (YAGNI). New dependencies or
  abstractions MUST be justified in the plan's Complexity Tracking table. No placeholder or
  unfinished features are presented as complete.

## Application Structure & Technology Constraints

- **Stack**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4,
  shadcn/ui, Rare UI (adapted blocks), Lucide icons with Morph Icons for icon morphs, React Hook Form, Zod,
  TanStack Query, Zustand (only when justified), ESLint.
- **Areas in scope**: public marketplace (home, search/browse, listing detail, business
  profiles), authentication (sign up, sign in, sign out, password reset, email verification),
  customer dashboard, provider (individual owner) dashboard, business dashboard, affiliate
  dashboard, admin dashboard, messages and notifications UI.
- **Categories** and their attribute fields are rendered from API data, never hard-coded.
- **Backend**: `rentivo-backend` at `/api/v1`; base URL comes from environment configuration
  (`NEXT_PUBLIC_API_URL`), never hard-coded.
- **Ports (local)**: frontend on `3001` (`next dev -p 3001` / `next start -p 3001`), API on
  `4000` (`http://localhost:4000/api/v1`), PostgreSQL on `3000` (backend only — the frontend
  never connects to the database). See `api-conventions.md` §0.

## Development Workflow & Quality Gates

- Every major feature follows the Spec Kit flow: `/speckit-specify` → `/speckit-clarify` →
  `/speckit-plan` → (`/speckit-checklist`) → `/speckit-tasks` → `/speckit-analyze` →
  `/speckit-implement`. Specs live in `specs/NNN-feature-name/`.
- A plan cannot pass its Constitution Check unless: every API call maps to an endpoint in
  `../shared/contracts/openapi.yaml` or a declared backend dependency (I), server/client
  component split is stated (II), role checks per route are listed (III), components reuse the
  design system (IV), the four view states are specified (V), and accessibility/responsive
  acceptance criteria are included (VI).
- Before a feature is complete: `npm run lint`, `npx tsc --noEmit` and `npm run build` pass,
  plus tests once present.
- Each stage report lists work done, files changed, dependencies added, tests run, remaining
  tasks, and known limitations.

## Governance

- This constitution supersedes other frontend practices. `AGENTS.md` gives runtime guidance and
  MUST NOT contradict it.
- Amendments are made with `/speckit-constitution`, documented in the Sync Impact Report, and
  versioned semantically (MAJOR: principle removed/redefined; MINOR: principle/section added or
  materially expanded; PATCH: clarifications).
- Changes to shared decisions (naming, auth, errors, roles, money) MUST be made in
  `../shared/contracts/api-conventions.md` first and reflected in both constitutions.
- Every plan review and code review verifies compliance; deviations require a Complexity
  Tracking justification.

**Version**: 2.1.0 | **Ratified**: 2026-11-27 | **Last Amended**: 2026-11-27
