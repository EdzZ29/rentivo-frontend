# UI Contract: Landing Page (frontend 001)

The frontend defines no API shapes (constitution I). This contract covers what the page exposes:
routes, outgoing links (the public URL contract other features must honour), backend
dependencies, and the reusable components later features build on.

## Backend dependency

- **Depends on backend `002-marketplace-catalog`** (shared contract v0.4.0), operations:
  `listCategories`, `listFeaturedListings`, `listRecommendedListings`, `listRecentListings`,
  `listPopularLocations`, `listProviders`. Public, no auth, cacheable.

## Routes

| Route | Rendering | Notes |
| --- | --- | --- |
| `/` | static shell + streamed data sections | `src/app/(public)/page.tsx` |
| `/opengraph-image.png` | static | social preview |
| (any unknown path) | `not-found.tsx` | branded 404 with "Back to home" |

## Outgoing links (URL contract for the next features)

| Link | Target owner |
| --- | --- |
| `/rentals` | browse (next feature) — accepts `q`, `category`, `city`, `start`, `end`, `sort` |
| `/rentals?category=<slug>` | browse |
| `/rentals?city=<city>` | browse |
| `/rentals?sort=-rating` ("See all" recommended), `/rentals?sort=-publishedAt` ("See all" recent), `/rentals` ("See all" featured) | browse |
| `/rentals/<slug>` | listing detail |
| `/providers/<slug>` | provider profile |
| `/login`, `/signup` | auth |
| `/become-a-provider`, `/affiliates` | provider onboarding, affiliate program |
| `/help`, `/terms`, `/privacy` | support/legal pages |
| `/#how-it-works`, `/#faq` | in-page anchors |

## Reusable components (props are the contract)

| Component | Location | Props |
| --- | --- | --- |
| `Logo` | `components/brand/logo.tsx` | `size?`, `withWordmark?`, `href?` (exists) |
| `CategoryIcon` | `components/brand/category-icon.tsx` | `iconKey: string`, `className?` |
| `SiteHeader` | `components/layout/site-header.tsx` | none |
| `MobileMenu` | `components/layout/mobile-menu.tsx` | `links: NavLink[]` (client) |
| `SiteFooter` | `components/layout/site-footer.tsx` | none (renders live categories in its own Suspense) |
| `ListingCard` | `components/marketplace/listing-card.tsx` | `listing: ListingCard` (contract type), `preload?: boolean` |
| `ListingCardSkeleton` | same file | none |
| `ProviderCard` | `components/marketplace/provider-card.tsx` | `provider: ProviderProfile` |
| `SectionHeader` | `components/marketplace/section-header.tsx` | `id`, `title`, `description?`, `href?`, `linkLabel?` |
| `SectionState` | `components/marketplace/section-state.tsx` | `kind: 'error' \| 'empty'`, `title`, `message?` |
| `RetryButton` | `components/shared/retry-button.tsx` | none (client; `router.refresh()`) |

## States per section

| Section | Loading | Empty | Error |
| --- | --- | --- | --- |
| Popular categories | 8 tile skeletons | hidden | message + retry |
| Featured / Recommended / Recent | 4 card skeletons | "New rentals are on the way" | message + retry |
| Popular locations | 6 chip skeletons | hidden | hidden (non-essential) |
| Verified providers | 4 card skeletons | hidden | hidden (non-essential) |
| Hero trust numbers | none (inline) | hidden | hidden |
| Search category select | none | field hidden | field hidden |
| Footer categories | text skeleton | hidden | hidden |
