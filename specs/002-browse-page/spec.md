# Feature Specification: Browse Page

**Feature Branch**: `002-browse-page`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "002-browse-page: The public browse/search results page /rentals for web on desktop, laptop, tablet and mobile, built on the real backend catalog search (backend 002-marketplace-catalog, GET /listings with facets; shared contract ../shared/contracts/openapi.yaml v0.4.0) — no frontend sample data. It honours the URL contract the landing page already links to (q, category, city, start, end, sort) and keeps every filter in the URL so searches are shareable, bookmarkable and work with back/forward. Layout follows sdd/design-references/browse.md. Filters from the contract: keyword, category and subcategory, city / near me, price range for a chosen pricing unit with the price histogram, category-specific attribute filters, minimum rating, verified providers only, available now; sort; pagination with result count; category counts. Results reuse the landing page ListingCard. Map with markers, popover card, synced with the list; no paid key; must not block the page. Loading, empty, error and invalid-URL states. Dates kept in the URL but not filtering until bookings exist. WCAG 2.2 AA, responsive from 320 px, Core Web Vitals measured, small client JS. Out of scope: listing detail, provider pages, favorites, booking, saved searches, auth."

## Overview

The browse page is where a visitor turns intent into a shortlist. They arrive from the home page
search, a category tile, a city chip, a "See all" link, or a shared link, and must immediately see
matching rentals, understand how many there are, and narrow them down by what matters for that kind
of rental (price per day for a car, bedrooms for a condo, megapixels for a camera). Everything shown
is live catalog data. The whole search lives in the page address, so a search can be shared,
bookmarked, reloaded, and navigated with the browser's back and forward buttons.

**Actors**

- **Guest / customer** — searching and comparing rentals; may use a phone or a laptop; may allow
  their location to find nearby rentals.
- **Someone opening a shared link** — expects to see exactly the search that was shared.
- **Search engine / link preview** — reads a meaningful title for the search.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See results for the search I came with (Priority: P1)

A guest arrives at the browse page from the home page (keyword, category, city, dates), from a
category or city link, a "See all" link, or a shared link. The page shows the matching rentals as
cards, the total number of results, the active filters as removable chips, and a sort control set
to what the link asked for. More results are reachable page by page.

**Why this priority**: Every entry point of the site leads here; if the arriving search is not
shown correctly, nothing else on the page matters.

**Independent Test**: Open each link the home page produces (e.g. `/rentals?q=van`,
`/rentals?category=cars-and-vehicles`, `/rentals?city=Cebu+City`, `/rentals?sort=-rating`,
`/rentals?sort=-publishedAt`) and verify the cards, order and total match the catalog for the same
search; go to page 2 and back.

**Acceptance Scenarios**:

1. **Given** a link with `q`, `category` and `city`, **When** the page loads, **Then** the results,
   their order and the total count equal the catalog's answer for that search, and each active
   filter appears as a removable chip.
2. **Given** a link with `sort=-rating` or `sort=-publishedAt`, **When** the page loads, **Then** the
   results are in that order and the sort control shows "Top rated" or "Newest".
3. **Given** more results than fit one page, **When** the guest goes to the next page, **Then** the
   next page of results is shown, the page number is in the address, and the browser's back button
   returns to the previous page of results.
4. **Given** `start` and `end` dates in the link, **When** the page loads, **Then** the dates are
   shown in the search bar with a short note that availability by date is coming soon, and they do
   not change the results.
5. **Given** a rental card, **When** the guest selects it, **Then** they go to that rental's detail
   page by its readable link name.
6. **Given** the page is reloaded or the link is opened in another browser, **When** it loads,
   **Then** the same results are shown (catalog changes aside).

---

### User Story 2 - Narrow results with filters and sort (Priority: P1)

A guest refines the results: changes the keyword, picks a category (and subcategory), a city, a
price range for a pricing unit (per hour, day, week or month) guided by a price distribution chart,
category-specific filters (e.g. transmission, seats, bedrooms), a minimum rating, verified providers
only, available now, and a sort order. Each change updates the results and the address, the count
updates, and every filter can be removed individually or all at once.

**Why this priority**: Narrowing a broad catalog to a shortlist is the core job of a browse page.

**Independent Test**: Apply each filter type, verify results and count match the catalog for the
same filters, verify the address changes, remove filters one by one and with "Clear all".

**Acceptance Scenarios**:

1. **Given** the category list, **When** the guest picks a category, **Then** the results show only
   that category, each category option shows how many results it would have, and the
   category-specific filters for that category appear.
2. **Given** a category with subcategories, **When** the guest picks a subcategory, **Then** results
   narrow to it; changing the category clears a subcategory and category filters that no longer
   apply.
3. **Given** the price filter, **When** the guest picks a pricing unit (e.g. per day) and a range,
   **Then** only rentals priced in that unit within the range are shown, a distribution chart shows
   how many rentals fall in each price band for that unit, and card prices are shown in that unit.
4. **Given** category-specific filters, **When** the guest chooses options (one or several),
   number ranges (e.g. 5–7 seats) or yes/no filters, **Then** results narrow accordingly.
5. **Given** minimum rating, verified providers only, or available now, **When** applied, **Then**
   results narrow accordingly.
6. **Given** the sort control, **When** the guest chooses Relevance, Distance, Price low→high,
   Price high→low, Top rated or Newest, **Then** results reorder; Relevance is offered only with a
   keyword and Distance only with a location.
7. **Given** several active filters, **When** the guest removes one chip or chooses "Clear all",
   **Then** the results and address update, and the keyword and sort remain unless cleared.
8. **Given** any filter change, **When** results update, **Then** the guest returns to page 1, the
   previous results stay visible (dimmed) until the new ones arrive, and the new count is announced
   to assistive technology.
9. **Given** filters were changed, **When** the guest presses the browser's back button, **Then** the
   previous search and its results are restored.

---

### User Story 3 - Find rentals near me and on a map (Priority: P2)

A guest asks to see rentals near them. Only then does the browser ask for their location; results
show distance and can be limited to a radius and sorted by distance. A map shows where results are
(approximate positions), and selecting a marker shows a small card for that rental; selecting a
card in the list highlights its marker. On a phone, the guest switches between list and map views.

**Why this priority**: Location matters for physical rentals, and the design reference centers on
the map, but results and filters are usable without it.

**Independent Test**: Grant a simulated location, verify distances, radius and distance sort match
the catalog; deny location and verify a clear message and unchanged results; open the map, select
markers and cards, and verify they stay in sync; make the map unavailable and verify the list still
works.

**Acceptance Scenarios**:

1. **Given** the guest selects "Near me", **When** they allow location, **Then** results are limited
   to the chosen radius (default 10 km), cards show distance (e.g. "1.2 km"), and the Distance sort
   becomes available and selected.
2. **Given** the guest denies location or it is unavailable, **When** they select "Near me",
   **Then** a short message explains it and offers searching by city instead; results do not change.
3. **Given** the map is shown, **When** results load, **Then** every result on the current page with
   a position appears as a marker; selecting a marker shows a popover card (image, rating, title,
   spec line, price) linking to the rental.
4. **Given** the list and map side by side, **When** the guest hovers or focuses a card, **Then** its
   marker is highlighted, and selecting a marker scrolls the list to its card.
5. **Given** a phone-sized screen, **When** the guest toggles "Map", **Then** the map replaces the
   list (and "List" brings it back), keeping the same results and filters.
6. **Given** the map service cannot load, **When** the page is used, **Then** the map area shows a
   short notice and the list, filters and sort keep working.
7. **Given** the guest hides the map on a wide screen, **When** they continue browsing, **Then** the
   results use the full width and the choice is kept in the address.

---

### User Story 4 - Stay oriented when results are empty, slow or failing (Priority: P1)

If a search has no results, the page says so and suggests removing the most restrictive filters
(each as a one-tap action) or browsing all rentals. If the catalog is slow, skeletons appear in the
shape of the results. If it fails, the page shows a calm message with "Try again", keeping the
search bar and filters usable. If the address contains values the catalog rejects (e.g. a filter
for the wrong category, a price range with min above max), the page drops or corrects only the
invalid part, tells the guest, and shows results for the rest.

**Why this priority**: Shared and hand-edited links, typos and outages are common; a dead end loses
the visitor.

**Independent Test**: Open a search with zero results, an address with invalid parameters, and the
page with the catalog stopped; verify the messages, the suggested actions and that the rest of the
page works.

**Acceptance Scenarios**:

1. **Given** a search with no results, **When** the page loads, **Then** it shows "No rentals match
   your search", lists the active filters as one-tap removals, and offers "Clear all filters".
2. **Given** the catalog responds slowly, **When** the page loads or filters change, **Then**
   skeleton cards (first load) or the dimmed previous results (refinement) are shown with a busy
   indicator, and the layout does not jump when results arrive.
3. **Given** the catalog is unavailable, **When** the page loads, **Then** the results area shows
   "We couldn't load rentals" with "Try again", and the search bar and filters remain usable.
4. **Given** an address with an invalid or unknown parameter (bad page number, unknown sort, min
   price above max price, attribute filter without or not matching the category, radius without a
   location), **When** the page loads, **Then** the invalid part is removed or corrected in the
   address, a short notice says which filter was ignored, and results for the remaining search are
   shown — never a broken page.
5. **Given** a page number beyond the last page, **When** the page loads, **Then** the last page is
   shown instead.

---

### User Story 5 - Use it comfortably on any device and with any input (Priority: P2)

On a phone, the guest sees the search box, horizontally scrolling category chips, a "Filters"
button with the number of active filters, sort, and the results list; filters open in a full-height
panel with "Show N results" and "Clear". On a laptop, filters sit in a sidebar next to the results
and the map. Everything works with a keyboard and a screen reader.

**Why this priority**: Most visitors are on phones; accessibility is a baseline requirement.

**Independent Test**: Use the page at 320, 375, 768, 1024 and 1440 px and with keyboard only;
open and close the filter panel; verify focus handling and announcements.

**Acceptance Scenarios**:

1. **Given** a phone-sized screen, **When** the guest opens Filters, **Then** a full-height panel
   opens with all filters, focus moves into it, Escape or "Close" returns focus to the Filters
   button, and "Show N results" applies and closes it.
2. **Given** a wide screen, **When** the page loads, **Then** filters are in a sidebar, results in a
   grid, and the map beside the results (when shown).
3. **Given** keyboard-only use, **When** the guest operates every filter, chip, sort, pagination
   and map toggle, **Then** all are reachable in a logical order with visible focus, and price
   range inputs can be typed as numbers (not only dragged).
4. **Given** results update, **When** the count changes, **Then** "N rentals found" is announced
   without moving focus.

---

### Edge Cases

- A category has no filterable attributes: only the general filters are shown.
- Attribute filters in the address for a category that is not selected: removed with a notice.
- A subcategory in the address without its category, or not belonging to it: removed with a notice.
- Unknown parameters (e.g. tracking parameters): kept in the address but ignored.
- Price filter without a unit: the unit defaults to per day; prices on cards follow the unit.
- Min price above max price: the two values are swapped and the guest is told.
- Very long keyword (over 100 characters): trimmed to 100 characters.
- Listing without a position: shown in the list, not on the map.
- Many markers close together: grouped with a count until zoomed in, so markers stay selectable.
- Location permission granted but very slow or inaccurate: a timeout message after 10 seconds;
  results unchanged.
- The guest's location never leaves the page except as rounded coordinates in the search request
  and the address; it is not stored.
- Dates where return is before pick-up, or in the past: kept out of the address with the same
  inline error as the home page search.
- JavaScript disabled or slow: results, pagination, sort and the filter form still work as normal
  page loads; the map and instant updates need scripting.
- Rapid filter changes: only the latest search's results are shown (no out-of-order results).
- Reduced motion: map and panel transitions are instant.

## Requirements *(mandatory)*

### Functional Requirements

**Address (URL) and navigation**

- **FR-001**: The page MUST be reachable at `/rentals` and MUST read the full search from the
  address: `q`, `category`, `subcategory`, `city`, `lat`, `lng`, `radiusKm`, `unit`, `minPrice`,
  `maxPrice`, attribute filters (`attr[<key>]`), `minRating`, `verifiedOnly`, `availableNow`,
  `sort`, `page`, `start`, `end`, and the map preference.
- **FR-002**: Every change to the search MUST update the address (without a full page reload when
  scripting is available) so that reload, sharing, bookmarks and back/forward reproduce it; filter
  changes reset to page 1.
- **FR-003**: The page MUST accept every link produced by the home page (landing page URL contract)
  unchanged, including `sort=-rating`, `sort=-publishedAt`, `city`, `category`, `q`, `start`, `end`.
- **FR-004**: The page title MUST describe the search (e.g. "Cars and Vehicles in Cebu City ·
  Rentivo", "Rentals for "van" · Rentivo", "Browse rentals · Rentivo").

**Results**

- **FR-005**: Results MUST be the catalog's answer for the search, in the catalog's order, shown
  with the shared rental card (photo, rating or "New", title, spec line, location, price per unit,
  badges); the card links to `/rentals/<slug>`.
- **FR-006**: The page MUST show the total number of results ("128 rentals") and the range shown
  ("1–20 of 128"), and MUST offer pagination (previous, next, page numbers with gaps) with 20
  results per page.
- **FR-007**: When a location is active, cards MUST show the distance ("850 m", "1.2 km").
- **FR-008**: When a price unit is chosen, card prices MUST be shown in that unit.

**Filters and sort**

- **FR-009**: Filters MUST include keyword, category, subcategory (when the category has any),
  city, near me with radius (1, 5, 10, 25, 50 km), price unit with min/max price and a price
  distribution chart for that unit, category-specific filters taken from the selected category's
  filterable attributes (multiple choice, single choice, number range, yes/no), minimum rating
  (any, 3+, 4+, 4.5+), verified providers only, available now.
- **FR-010**: Category options MUST show their result counts for the current search (excluding the
  category filter itself).
- **FR-011**: Sort MUST offer Relevance (only with a keyword), Distance (only with a location),
  Price low→high, Price high→low, Top rated and Newest; the default follows the catalog's rule
  (relevance with a keyword, distance with a location, otherwise newest).
- **FR-012**: Active filters MUST appear as chips that remove that filter; "Clear all" MUST remove
  all filters (keeping the keyword unless the guest clears it too).
- **FR-013**: Changing the category MUST remove the subcategory and attribute filters that do not
  belong to the new category.
- **FR-014**: The pick-up and return dates MUST be kept in the address and shown in the search bar,
  with a visible note that results are not yet filtered by date.

**Location and map**

- **FR-015**: The visitor's location MUST be requested only after they choose "Near me"; denial,
  unavailability or a 10-second timeout MUST show a message and leave results unchanged. The
  location MUST NOT be stored by the site; coordinates in the address are rounded to about 100 m.
- **FR-016**: A map MUST show the current page's results at their approximate positions, group
  close markers, show a popover card for the selected marker, and stay in sync with the list
  (hover/focus highlights a marker; selecting a marker reveals its card).
- **FR-017**: The map MUST be optional to the page: it loads after the results, never delays them,
  needs no paid service key, and when unavailable shows a notice while the list keeps working.
- **FR-018**: On wide screens the map MUST be toggleable (shown by default, choice kept in the
  address); on phones a List / Map switch MUST swap the views.

**States**

- **FR-019**: First load MUST show skeleton cards in the final card shape; refinements MUST keep the
  previous results visible but dimmed and marked busy until new results arrive; only the latest
  search's results are ever shown.
- **FR-020**: No results MUST show a message, the active filters as one-tap removals, and "Clear all
  filters".
- **FR-021**: Catalog failures MUST show "We couldn't load rentals" with "Try again" in the results
  area only; visitors never see raw errors or internal addresses.
- **FR-022**: Invalid address values MUST be dropped or corrected (as listed in the edge cases and
  US4) with a short notice naming the ignored filter, and the corrected search MUST be shown. Values
  the catalog rejects MUST be handled the same way using the catalog's field-level error.

**Layout, access and performance**

- **FR-023**: On phones the page MUST show search, category chips (scrolling horizontally), a
  Filters button with the active-filter count, sort, List/Map switch and results; filters open in a
  full-height panel with "Show N results" and "Clear". On laptops and wider, filters are in a
  sidebar.
- **FR-024**: The page MUST meet WCAG 2.2 AA: labelled controls, logical focus order, visible focus,
  keyboard-operable filters, panel and map toggle, typed price inputs alongside any slider, result
  count changes announced politely, map markers reachable from the list.
- **FR-025**: Results, sort, pagination and the filter form MUST work as normal page loads without
  scripting (the filter form submits as a regular form).
- **FR-026**: The layout MUST work from 320 px to wide desktop screens with no horizontal page
  scrolling.

### Key Entities

- **Search**: keyword, category, subcategory, city, location (lat, lng, radius), price unit and
  range, attribute filters, minimum rating, verified only, available now, sort, page, dates, map
  preference — all carried in the address.
- **Result page**: rental cards (as in the landing page), total count, page and page size.
- **Facets**: result counts per category, price distribution bands (from, to, count) and min/max
  for the chosen unit.
- **Category filter definition**: the category's filterable attributes (key, label, type, options,
  unit) and its subcategories, from the catalog.
- **Map marker**: rental position (approximate), title, price, link name.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a mid-range phone over a fast 4G connection, the first results appear within 2.5
  seconds of opening a browse link, the page responds to input within 200 ms, and visual shifts stay
  below 0.1, measured on the production build.
- **SC-002**: After a filter change, updated results appear within 1 second on a broadband
  connection for 95% of searches against the demo catalog.
- **SC-003**: For a fixed set of at least 15 searches covering every filter type, sort and page,
  100% of shown results, order and totals match the catalog for the same search (automated).
- **SC-004**: 100% of the landing page's outgoing browse links open with the intended search
  applied (automated).
- **SC-005**: Any address with invalid parameters produces a working results page (no error page)
  in 100% of a set of at least 10 malformed links (automated).
- **SC-006**: Automated accessibility checks report 0 serious or critical violations with filters
  open and closed, on phone and desktop; the whole flow works with keyboard only.
- **SC-007**: At 320, 360, 768, 1024, 1280 and 1440 px there is no horizontal page scrolling and no
  overlapping or clipped text.
- **SC-008**: The page's own interactive code, excluding the map, stays under 120 KB compressed;
  the map's code loads only when the map is shown.

## Assumptions

- The backend catalog (feature 002) provides search with facets, categories with filterable
  attributes and subcategories, and approximate listing positions; it already validates every
  parameter and returns field-level errors.
- 20 results per page (the catalog's default); numbered pagination rather than infinite scroll,
  because it keeps positions shareable and works without scripting.
- Map: an open, key-free map service (OpenStreetMap-based tiles) is acceptable for launch; the
  provider choice and its attribution are settled in the plan. The map shows the current page's
  results, not all results.
- On wide screens the map is shown by default (as in the design reference); on phones the list is
  the default view.
- Price ranges are whole pesos per the chosen unit; the price chart uses the catalog's distribution
  for the current search without the price filter.
- Dates do not filter results until the bookings feature provides availability.
- Distance uses the catalog's calculation; walking time ("4 min") from the design reference is not
  shown until a routing service is chosen.
- The favorite heart on cards appears with the favorites feature.
- Listing detail (`/rentals/<slug>`) and provider pages are the next feature; until then card links
  lead to the site's not-found page.
- English only.
