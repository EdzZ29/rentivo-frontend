# Feature Specification: Landing Page

**Feature Branch**: `001-landing-page`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "001-landing-page: The public Rentivo landing page (home, route /) for web on desktop, laptop, tablet and mobile, built on the real backend catalog API (backend feature 002-marketplace-catalog, shared contract ../shared/contracts/openapi.yaml v0.4.0) — no frontend sample data. Includes the frontend foundation the page needs: src/ structure (already created), design tokens (Rentivo palette, Geist, no gradients — already in globals.css), the Rentivo logo as default logo and favicon (already added: src/components/brand/logo.tsx), shadcn/ui as the base component system, a single icon set (confirm Morph Icons availability or record the fallback), a typed server-side API client for /api/v1 (base URL from env, Problem Details parsing), next/image configured for the API's /media images, loading/empty/error states. Sections (master spec §8 Homepage): sticky navigation bar (logo, Browse rentals, How it works, Become a provider, Affiliate program, Log in / Sign up buttons — auth pages come in a later feature), hero with headline "Rent More. Own Less." and a search form (keyword, category, location/city, rental dates) that submits to the browse page /rentals with URL search params, popular categories (from GET /categories?sort=popular with icons and counts), featured rentals (GET /listings/featured), recommended rentals (GET /listings/recommended), recently added (GET /listings/recent), popular rental locations (GET /locations), verified rental providers (GET /providers), how Rentivo works (3–4 steps), benefits for owners + become a provider CTA, affiliate program promotion, customer testimonials (static editorial content clearly not presented as verified reviews), FAQ (accordion), footer (links, categories, legal, social). Listing cards follow sdd/design-references/browse.md (image on light background, distance/rating row, title, spec subtitle, price per unit, favorite heart deferred to favorites feature). Each data section handles loading (skeleton), empty and API-error states without breaking the rest of the page; data is fetched on the server and cached briefly. Accessibility WCAG 2.2 AA, responsive from 320 px, Core Web Vitals measured. Brand color: Rentivo palette (navy/royal blue) for UI, logo green #65C298 only in the logo (default until the owner decides, sdd/design-references/brand.md). Out of scope: the browse page /rentals, listing detail, provider pages, auth, favorites, dashboards (next features) — links to them are present and those routes are delivered by the next frontend features. Source: ../sdd/master-spec.md §8, §12, §13, §17; design references ../sdd/design-references/."

## Overview

The landing page is Rentivo's front door. A first-time visitor — on a phone in Cebu or a laptop in
Makati — must understand in seconds what Rentivo is ("Rent More. Own Less."), find something to
rent, and trust the platform enough to continue. Owners and businesses must see why they should list
their items, and creators why they should join the affiliate program. Everything shown about rentals
(categories, listings, locations, providers) is live data from the Rentivo catalog; only marketing
copy (how it works, benefits, testimonials, FAQ) is editorial.

This feature also lays the shared foundation every later page reuses: the brand (logo, favicon,
colors, type), the base components, the icon set, and a single way to read data from the Rentivo API.

**Actors**

- **Guest / customer** — wants to rent something; arrives with or without a specific need.
- **Prospective provider** — an individual or business considering listing rentals.
- **Prospective affiliate** — a creator or partner considering promoting Rentivo.
- **Search engine / link preview** — reads the page title, description and preview image.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand Rentivo and start a search (Priority: P1)

A guest lands on the home page, immediately sees the Rentivo logo, the promise "Rent More. Own
Less.", a short explanation, and a search form. They type what they need (e.g. "van"), optionally
pick a category, a city, and pick-up/return dates, and submit. They are taken to the browse page
with their choices kept in the link, so the search can be shared or bookmarked.

**Why this priority**: The first job of the home page is to convert a visit into a search; without
it, nothing else on the page matters.

**Independent Test**: Open the home page on a phone and on a desktop; within the first screen the
headline and search are visible without scrolling; submit a search and confirm the browse link
carries every entered value.

**Acceptance Scenarios**:

1. **Given** a guest opens the home page, **When** it loads, **Then** the logo, the headline "Rent
   More. Own Less.", a one-sentence explanation and the search form are visible in the first screen
   on mobile (360 × 640) and desktop (1440 × 900).
2. **Given** the search form, **When** the guest enters a keyword, chooses a category from the live
   category list, enters a city and picks dates, and submits, **Then** they are sent to the browse
   page with `q`, `category`, `city`, `start` and `end` in the link (empty fields omitted).
3. **Given** the guest picks a return date before the pick-up date, **When** they submit, **Then**
   the form explains the problem next to the date fields and does not navigate.
4. **Given** the guest submits an empty form, **When** they submit, **Then** they are taken to the
   browse page showing all rentals.
5. **Given** a keyboard-only or screen-reader user, **When** they use the form, **Then** every field
   has a visible label, focus order follows the visual order, and errors are announced.

---

### User Story 2 - Discover rentals from live catalog data (Priority: P1)

Without searching, a guest scrolls and discovers: popular categories (with how many rentals each
has), featured rentals, recommended rentals, recently added rentals, popular cities, and verified
providers. Each rental card shows its photo, rating and number of reviews, title, a short spec line,
location and price per unit (e.g. "₱1,800 / day"); selecting a card opens that rental; selecting a
category or city opens the browse page filtered by it.

**Why this priority**: Most visitors browse before they search; real, attractive listings build
trust and show the breadth of the marketplace.

**Independent Test**: With the backend's demo data, open the home page and verify each section shows
the same items, counts and prices the API returns, in the API's order; select a card, a category and
a city and confirm the destination links.

**Acceptance Scenarios**:

1. **Given** the catalog has data, **When** the page loads, **Then** "Popular categories" shows up to
   8 categories with icon, name and rental count, most popular first, each linking to the browse page
   filtered by that category.
2. **Given** featured, recommended and recently added rentals exist, **When** the page loads,
   **Then** each section shows up to 8 cards in the order provided by the catalog, with image (with
   alt text), rating and review count, title, spec line, city/area, price and unit exactly as
   provided (e.g. "₱2,300 / day", "₱6,500 / month"), and badges ("Featured", "Last unit").
3. **Given** popular locations exist, **When** the page loads, **Then** "Popular locations" lists the
   cities with their rental counts, each linking to the browse page filtered by city.
4. **Given** verified providers exist, **When** the page loads, **Then** "Verified providers" shows
   up to 8 providers with initials or avatar, name, verified mark, individual/business type, number
   of rentals and rating, each linking to the provider's public profile.
5. **Given** a rental card, **When** the guest selects it, **Then** they go to that rental's detail
   page (by its readable link name).
6. **Given** a section has no items, **When** the page loads, **Then** that section is hidden (or
   shows a short friendly message for core sections) and the rest of the page is unaffected.

---

### User Story 3 - Page stays usable when data is slow or unavailable (Priority: P1)

If the catalog is slow, sections show placeholder skeletons while the rest of the page (hero,
search, how it works, FAQ…) is already usable. If the catalog fails, each affected section shows a
calm message with a retry option instead of breaking the page; the search form still works (the
category field is hidden if categories cannot be loaded).

**Why this priority**: A landing page that goes blank when one request fails loses every visitor
during an outage; resilience is part of the core experience, not polish.

**Independent Test**: Load the page with the API delayed (sections show skeletons, hero is
interactive), and with the API stopped (sections show error messages with retry, no page-level
error, search still submits).

**Acceptance Scenarios**:

1. **Given** the catalog responds slowly, **When** the page loads, **Then** the hero, search, and
   editorial sections appear first and each data section shows a skeleton of its final shape (no
   layout jump larger than the visual stability goal when data arrives).
2. **Given** the catalog is unreachable, **When** the page loads, **Then** each data section shows
   "We couldn't load …" with a "Try again" action, editorial sections render normally, and the page
   does not show a full-page error.
3. **Given** categories failed to load, **When** the guest uses the search form, **Then** the
   category field is hidden and search by keyword/city/dates still works.
4. **Given** data loaded once, **When** another visitor opens the page within a short time, **Then**
   the page is served quickly from recent data (catalog content may be up to about a minute old).

---

### User Story 4 - Learn how Rentivo works and why to join (Priority: P2)

A guest reads how renting works (search, book, pick up, return — in 3–4 steps), a prospective owner
sees the benefits of listing on Rentivo and a "Become a provider" call to action, and a creator sees
the affiliate program promotion with a call to action. Testimonials from early users and an FAQ
answer common concerns (payments, safety, deposits, cancellations, verification).

**Why this priority**: Converts providers and affiliates (the supply side and growth engine) and
answers trust questions, but follows the core rental discovery.

**Independent Test**: Read each editorial section on mobile and desktop; open and close every FAQ
item with mouse and keyboard; follow the provider and affiliate calls to action.

**Acceptance Scenarios**:

1. **Given** the "How Rentivo works" section, **When** read, **Then** it explains the rental flow in
   3–4 numbered steps with short text and an icon each.
2. **Given** the owners section, **When** read, **Then** it lists at least 4 benefits (earn from idle
   items, verified renters, flexible pricing per hour/day/week/month, business tools) and a "Become a
   provider" button.
3. **Given** the affiliate section, **When** read, **Then** it explains earning commissions for
   referrals and offers a "Join the affiliate program" button.
4. **Given** testimonials, **When** shown, **Then** they are clearly presented as stories from early
   users (no star ratings or claims of verified bookings attached to them).
5. **Given** the FAQ, **When** a guest activates a question with mouse, touch or keyboard, **Then**
   the answer expands and its state is announced; at least 6 questions are covered.

---

### User Story 5 - Navigate the site from any screen size (Priority: P2)

A guest uses the header to reach Browse rentals, How it works (in-page), Become a provider, the
Affiliate program, Log in and Sign up; the header stays available while scrolling. On small screens
these move into a menu. The footer offers the full link map: categories, company, support, legal,
and social links.

**Why this priority**: Required for a complete page and for every later page, but discovery and
search come first.

**Independent Test**: Use the header and footer on mobile (menu open/close, focus trapped while
open, closes on Escape) and desktop; confirm every link destination.

**Acceptance Scenarios**:

1. **Given** any screen width, **When** the guest scrolls, **Then** the header stays visible at the
   top and does not cover focused content.
2. **Given** a screen narrower than a tablet, **When** the guest opens the menu, **Then** all header
   links are available, focus moves into the menu, Escape or the close button closes it and focus
   returns to the menu button.
3. **Given** the footer, **When** read, **Then** it lists the top categories (from live data), links
   to how it works, become a provider, affiliate program, help/FAQ, terms, privacy, and the brand
   with tagline and current year.

---

### Edge Cases

- A listing has no image or its image fails to load: the card shows a neutral placeholder of the
  same size with the listing title as text alternative; layout does not shift.
- Very long titles, city names or provider names: truncated with an ellipsis on cards (full text in
  the accessible name), never overflowing the card.
- Prices with centavos ("₱1,250.50") and large amounts ("₱38,000 / month") format correctly; price
  units shown as "hour", "day", "week", "month".
- A category has zero rentals: it can still appear in the footer, but popular categories show only
  categories with at least one rental.
- Fewer than 4 items in a section: the row adapts without empty gaps; fewer than 1 → section hidden.
- Duplicate listings across featured/recommended/recent: allowed (each section reflects its own
  rule).
- The API base address is misconfigured: data sections show their error state; nothing crashes; the
  problem is logged on the server without exposing addresses to visitors.
- Slow network on mobile: images load lazily below the first screen; the first screen's image loads
  with priority.
- Reduced motion preference: no animated transitions beyond instant state changes.
- Dates: pick-up date cannot be in the past; dates are shown in the visitor's locale but sent as
  YYYY-MM-DD.
- JavaScript disabled or slow: links, cards and the search form (as a normal form submission) still
  work; only the mobile menu and FAQ need interaction (FAQ content remains readable).

## Requirements *(mandatory)*

### Functional Requirements

**Brand and foundation**

- **FR-001**: The page MUST use the Rentivo logo (mark + "Rentivo" wordmark) in the header and
  footer, and the logo as the site icon on browsers and phone home screens.
- **FR-002**: The page MUST use only the Rentivo palette (Deep Navy, Royal Blue, Light Blue, white,
  dark/muted text, borders, plus success/warning/error states); no gradients; the logo green appears
  only in the logo.
- **FR-003**: All interface elements MUST come from one shared component set (buttons, inputs,
  selects, cards, badges, accordions, skeletons, menus) and one icon set, so later pages look
  consistent. Where a control must work without scripting (the search form's select, the FAQ
  accordion), the shared component is a styled native element using the same tokens.
- **FR-004**: All catalog data MUST be read from the Rentivo API defined in the shared contract;
  the API address comes from configuration; no rental, category, city or provider data is written
  into the page code.
- **FR-005**: API errors MUST be recognized by their stable error code and handled per section;
  visitors never see raw error text, stack traces or internal addresses.

**Header and navigation**

- **FR-006**: A sticky header MUST show the logo (linking home), "Browse rentals", "How it works"
  (in-page link), "Become a provider", "Affiliate program", "Log in" and "Sign up".
- **FR-007**: Below tablet width, header links MUST move into an accessible menu (focus managed,
  closes with Escape and on navigation).

**Hero and search**

- **FR-008**: The hero MUST show the headline "Rent More. Own Less.", a one-sentence value
  statement, the search form, and short trust indicators derived from live data where available
  (e.g. number of rentals and cities) — hidden if the data is unavailable.
- **FR-009**: The search form MUST offer keyword, category (from live categories), city, pick-up
  date and return date; it submits to `/rentals` with `q`, `category`, `city`, `start`, `end`,
  omitting empty values; it validates that return is after pick-up and pick-up is not in the past.
- **FR-010**: The search form MUST work as a plain form submission without client-side scripting.

**Live discovery sections**

- **FR-011**: "Popular categories" MUST show up to 8 categories with at least one rental, ordered
  by popularity, each with icon, name and rental count, linking to `/rentals?category=<slug>`.
- **FR-012**: "Featured rentals", "Recommended for you" and "Recently added" MUST each show up to 8
  rental cards in the catalog's order, with a "See all" link to the browse page (sorted
  appropriately where the browse page supports it).
- **FR-013**: Each rental card MUST show: primary image with alt text, rating with review count
  (or "New" when there are no reviews), title, spec line, city and area, price with unit, and badges
  (Featured, Last unit); the whole card links to `/rentals/<slug>`; a favorite control is not shown
  until the favorites feature exists.
- **FR-014**: "Popular locations" MUST list cities with rental counts, linking to
  `/rentals?city=<city>`.
- **FR-015**: "Verified providers" MUST show up to 8 verified providers with avatar or initials,
  name, verified mark, type, rental count and rating, linking to `/providers/<slug>`.
- **FR-016**: Each data section MUST have its own loading (skeleton), empty and error state; a
  failure in one section MUST NOT affect others; error states offer "Try again".
- **FR-017**: Catalog data MUST be fetched on the server and may be reused for up to 60 seconds, so
  repeated visits are fast and the catalog is not overloaded.

**Editorial sections**

- **FR-018**: "How Rentivo works" MUST explain renting in 3–4 steps (find, book, pick up, return)
  with icons.
- **FR-019**: "For owners and businesses" MUST list at least 4 benefits and a "Become a provider"
  call to action.
- **FR-020**: "Affiliate program" MUST describe earning commissions by referring customers and
  providers, with a "Join the affiliate program" call to action.
- **FR-021**: "What people say" MUST show 3 short testimonials presented as early-user stories,
  without ratings or verification claims.
- **FR-022**: "Frequently asked questions" MUST answer at least 6 questions (how renting works,
  payments, deposits, cancellations, verification and safety, becoming a provider) in an accessible
  accordion.

**Footer and metadata**

- **FR-023**: The footer MUST show the logo and tagline, top categories (live data, hidden on
  failure), company links (how it works, become a provider, affiliate program), support (FAQ, help),
  legal (terms, privacy), social links, and the copyright with the current year.
- **FR-024**: The page MUST have a descriptive title, meta description, social preview image with
  the Rentivo brand, and language set to English.

**Quality**

- **FR-025**: The page MUST meet WCAG 2.2 AA: semantic landmarks and headings in order, visible
  focus, keyboard operability, color contrast ≥ 4.5:1 for text, text alternatives for images,
  announced loading and error states, reduced-motion support.
- **FR-026**: The layout MUST work from 320 px to wide desktop screens with no horizontal page
  scrolling; card rows scroll horizontally on small screens where appropriate, with visible
  affordance.
- **FR-027**: Images MUST be served in sizes appropriate to the screen, load lazily below the first
  screen, and reserve their space to avoid layout shift.

### Key Entities

- **Category summary**: name, readable link name, icon, number of rentals (from the catalog).
- **Rental card**: link name, title, spec line, primary image (address, alt text, size), rating,
  review count, city, area, price amount and currency with unit, badges.
- **Popular location**: city and number of rentals.
- **Provider summary**: link name, display name, type (individual/business), verified flag, avatar,
  number of rentals, rating, number of reviews.
- **Search request**: keyword, category, city, pick-up date, return date (carried in the link to
  the browse page).
- **Editorial content**: steps, benefits, testimonials, FAQ entries — maintained with the page, not
  catalog data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a mid-range phone over a fast 4G connection, the main content (headline and search)
  appears within 2.5 seconds, the page responds to input within 200 ms, and visual shifts stay below
  0.1 (Core Web Vitals "good" thresholds), measured on the production build.
- **SC-002**: A first-time visitor can start a search (fill keyword and submit) in under 20 seconds
  and in no more than 3 interactions from page load.
- **SC-003**: 100% of rentals, categories, cities and providers shown on the page match the catalog
  for the same moment (verified against the API in automated tests); no item is invented by the page.
- **SC-004**: With the catalog unavailable, 100% of editorial sections and the search form remain
  usable, and every data section shows its error state (verified by a test run with the API down).
- **SC-005**: Automated accessibility checks report 0 serious or critical violations; the full page
  can be used with keyboard only.
- **SC-006**: At widths 320, 360, 768, 1024, 1280 and 1440 px, there is no horizontal page scrolling
  and no overlapping or clipped text (verified with screenshots).
- **SC-007**: The page's own interactive code sent to the browser stays under 100 KB compressed
  (excluding the framework), keeping the page lightweight.

## Assumptions

- The backend catalog (feature 002) is running with demo data for development; the API's public base
  URL is configured for the web app.
- The browse page (`/rentals`), listing detail (`/rentals/<slug>`), provider profiles
  (`/providers/<slug>`), auth (`/login`, `/signup`), "Become a provider" (`/become-a-provider`),
  affiliate (`/affiliates`), help, terms and privacy pages are delivered by the next frontend
  features; this page links to their final addresses. Until each exists, its link leads to the
  site's not-found page, which offers a way back home.
- Brand color: the logo green is used only in the logo until the project owner chooses otherwise
  (sdd/design-references/brand.md).
- Testimonials and FAQ answers are editorial copy written for launch and reviewed by the owner; they
  are not catalog data.
- "Recommended for you" is the same for every visitor until accounts and personalization exist.
- Distance on cards is not shown on the landing page (the visitor's location is not requested
  here); it appears on the browse page.
- The icon set: Morph Icons is used if it provides an installable package or SVG set usable in the
  web app; otherwise one consistent open-source outline set is chosen and recorded in the plan
  (frontend constitution TODO(ICON_LIBRARY)).
- English only for now; Filipino localization is a later feature.
- Out of scope: browse/search results, listing detail, provider pages, authentication, favorites,
  booking, dashboards, newsletter sign-up, analytics tracking.

## Amendment 1 — Modern visual refresh (2026-11-27)

Requested by the project owner with a reference design
(`../sdd/design-references/images/landing-modern-reference.webp`, notes in
`../sdd/design-references/landing-modern.md`): modern typography, a more modern layout following
the reference, and animations. Content, data and behaviour above are unchanged.

- **FR-028**: The site MUST use one modern geometric sans-serif family for all text (headings,
  body, controls), with a tighter, larger heading scale.
- **FR-029**: The hero MUST be a large rounded panel with a full-width Philippine landscape photo
  under a solid navy tint, the headline and value statement in white, the rotating "Verified
  providers" badge, and the search card overlapping the panel's lower edge (revised: no vehicle
  image). Category
  choices in the search card MUST be pill-shaped options from the live categories ("All" first),
  scrolling horizontally on small screens and working without scripting.
- **FR-030**: Cards and tiles MUST follow the reference: large rounded image tiles with the text
  below, generous spacing, larger section headings.
- **FR-031**: The page MUST use subtle motion: hero content entrance, a slow settle-in zoom of the hero photo, the rotating badge,
  sections revealing as they scroll into view, and hover/focus lift on cards and tiles. Motion MUST
  NOT delay the main content (the headline is never hidden while animating), MUST NOT cause layout
  shift, and MUST be removed entirely when the visitor prefers reduced motion.
- SC-001, SC-005, SC-006 and SC-007 still apply to the refreshed page.
