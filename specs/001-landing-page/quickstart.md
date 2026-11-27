# Quickstart & Validation: Landing Page (frontend 001)

UI contract: [contracts/ui-contract.md](contracts/ui-contract.md) · data: [data-model.md](data-model.md).

## Prerequisites

- Backend running with demo data (`rentivo-backend`: `npm run migration:run`, `npm run demo:seed`,
  `npm run start:dev` → `http://localhost:4000`).
- `rentivo-frontend/.env.local`:

  ```env
  NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
  ```

## Run

```bash
cd rentivo-frontend
npm install
npm run gen:api      # regenerate contract types after the shared contract changes
npm run dev          # http://localhost:3001
```

## Validation scenarios

| # | Story | Action | Expected |
| --- | --- | --- | --- |
| 1 | US1 | Open `/` at 360×640 and 1440×900 | Logo, "Rent More. Own Less.", one-line value statement and search visible without scrolling |
| 2 | US1 | Search "van", category Cars and Vehicles, city "Cebu City", dates | Navigates to `/rentals?q=van&category=cars-and-vehicles&city=Cebu+City&start=…&end=…` |
| 3 | US1 | Return date before pick-up | Inline error, no navigation |
| 4 | US2 | Compare sections with `GET /api/v1/listings/featured`, `/recommended`, `/recent`, `/categories?sort=popular`, `/locations`, `/providers` | Same items, order, counts, prices ("₱1,800 / day", "₱6,500 / month") |
| 5 | US2 | Car cards | Owner's car photos shown sharp, on a light background, no layout jump |
| 6 | US3 | Stop the backend, reload | Hero, search, how it works, FAQ render; data sections show "We couldn't load …" + Try again; no full-page error |
| 7 | US3 | Restart backend, press Try again | Sections fill in without a full reload |
| 8 | US4 | Tab to FAQ items, press Enter/Space | Answers open/close; state announced |
| 9 | US5 | At 375 px open the menu, Tab, Escape | Focus moves into the menu, Escape closes, focus returns to the button |
| 10 | — | Visit `/nope` | Branded 404 with "Back to home" |

## Automated checks

```bash
npm run lint && npx tsc --noEmit && npm test && npm run build
npm run test:e2e          # Playwright vs `next start` on :3011 + backend demo data (incl. axe, widths, API-down)
npm run perf              # LCP/CLS on the production build with Fast 4G + 4× CPU; client JS budget
```
