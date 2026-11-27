# Data Model: Landing Page (frontend 001)

The page owns no persisted data. It reads catalog data through types **generated** from the shared
contract (`src/lib/api/schema.d.ts`, `npm run gen:api`) and keeps small editorial content in code.
Shapes below reference contract schemas; they are not redefined.

## Catalog data (contract `../shared/contracts/openapi.yaml` v0.4.0)

| View | Source operation | Contract schema | Used fields |
| --- | --- | --- | --- |
| Popular categories | `listCategories` `?sort=popular&limit=8` | `Category` | `slug`, `name`, `iconKey`, `listingCount` (> 0 only) |
| Search category options | `listCategories` (cached, same call reused) | `Category` | `slug`, `name` |
| Featured / Recommended / Recent | `listFeaturedListings`, `listRecommendedListings`, `listRecentListings` `?limit=8` | `ListingCard` | `slug`, `title`, `subtitle`, `image{url,alt,width,height}`, `price{unit, price{amount,currency}}`, `rating`, `reviewCount`, `city`, `area`, `badges` |
| Popular locations | `listPopularLocations` `?limit=6` | inline `{city, listingCount}` | both |
| Verified providers | `listProviders` `?verifiedOnly=true&limit=8` | `ProviderProfile` | `slug`, `displayName`, `type`, `verified`, `avatarUrl`, `listingCount`, `ratingAverage`, `reviewCount` |
| Hero trust numbers | derived from `listCategories` (sum of `listingCount`) and `listPopularLocations` (count of cities) | — | hidden when either is unavailable |

Display rules (from the spec):

- **Rating**: `rating.toFixed(1)` + `(reviewCount)`; `reviewCount = 0` → "New".
- **Price**: `formatMoney(price.price)` + " / " + unit label (`HOUR→hour`, `DAY→day`,
  `WEEK→week`, `MONTH→month`). Amount is a decimal string; never used in arithmetic.
- **Badges**: `FEATURED → "Featured"`, `LAST_UNIT → "Last unit"`; `AVAILABLE_NOW` is not shown on
  the landing page (every recommended card has it — no signal).
- **Location line**: `${area}, ${city}`.
- **Provider initials** (no avatar): first letters of the first two words of `displayName`.
- **Category icon**: `iconKey` → Lucide icon map; unknown keys → a generic "box" icon.

## Section state (per data section)

```text
loading ──(data, ≥1 item)──▶ ready
   │──────(data, 0 items)──▶ empty   → section hidden (featured/recommended/recent show a short
   │                                    "New rentals are on the way" note; others hidden)
   └──────(ApiError | network)──▶ error → "We couldn't load <section>." + Try again
```

`ApiError` carries `status`, `code` (Problem Details `code`, e.g. `SERVICE_UNAVAILABLE`,
`RATE_LIMITED`, `NETWORK_ERROR` for fetch failures/timeouts) and `traceId` (logged server-side,
never shown).

## Search request (to the browse page)

| Param | From | Rule |
| --- | --- | --- |
| `q` | keyword input | trimmed, ≤ 100 chars (matches contract `q` maxLength) |
| `category` | select | a slug from live categories |
| `city` | input (with city suggestions) | trimmed, ≤ 80 chars |
| `start` | date | `YYYY-MM-DD`, not before today |
| `end` | date | `YYYY-MM-DD`, after `start` |

Empty values are omitted by the enhancer; the browse page (next feature) maps `start`/`end` to
availability once bookings exist.

## Editorial content (`src/features/landing/content.ts`)

- `HOW_IT_WORKS`: 4 steps `{ icon, title, text }`.
- `OWNER_BENEFITS`: ≥ 4 `{ icon, title, text }`.
- `TESTIMONIALS`: 3 `{ quote, name, role, city }` — labelled "Stories from early users"; no
  ratings.
- `FAQ`: ≥ 6 `{ question, answer }`.
- `FOOTER_LINKS`: groups `{ title, links: { label, href }[] }`.
