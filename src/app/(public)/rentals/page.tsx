import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import heroPhoto from "../../../../public/hero/el-nido.webp";
import { BookingBar } from "@/features/browse/booking-bar";
import { bookingModeFor, formatDay, formatTime, splitDateTime } from "@/features/browse/booking-modes";
import { ClipboardList, SlidersHorizontal } from "lucide-react";
import { CategoryIcon } from "@/components/brand/category-icon";
import { ListingCardSkeleton } from "@/components/marketplace/listing-card";
import { ChipScroller } from "@/components/shared/chip-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { BrowseForm, ResultsRegion } from "@/features/browse/browse-form";
import { FiltersPanel } from "@/features/browse/filters-panel";
import {
  EmptyResults,
  FilterChips,
  Notice,
  Pagination,
  ResultsCount,
  ResultsError,
  ResultsGrid,
  SortSelect,
  ViewToggle,
} from "@/features/browse/results";
import {
  activeFilters,
  clearedSearch,
  parseSearch,
  searchTitle,
  sortedQuery,
  toApiQuery,
  toHref,
  withChanges,
  type BrowseSearch,
  type RawParams,
} from "@/features/browse/search";
import { isApiError } from "@/lib/api/errors";
import type { Category } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { getCategories, searchListings, type SearchResult } from "@/services/catalog";

const CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
/** Parameters the page understands; anything else (e.g. utm_*) is kept but ignored. */
const KNOWN = /^(q|category|subcategory|city|lat|lng|radiusKm|unit|minPrice|maxPrice|minRating|verifiedOnly|availableNow|sort|page|start|startTime|end|endTime|view|ignored|attr(Min|Max)?\[.+\])$/;

/** "Thu, Dec 3, 10:00 AM" for a saved search date; "…" when missing. */
function describeDate(value?: string): string {
  if (!value) return "…";
  const { date, time } = splitDateTime(value);
  return time ? `${formatDay(date)}, ${formatTime(time)}` : formatDay(date);
}

async function loadCategories(): Promise<Category[] | null> {
  try {
    return await getCategories();
  } catch {
    return null;
  }
}

export async function generateMetadata({ searchParams }: PageProps<"/rentals">): Promise<Metadata> {
  const categories = (await loadCategories()) ?? [];
  const { search } = parseSearch(await searchParams, categories);
  return {
    title: searchTitle(search, categories),
    description: "Search and compare rentals across the Philippines: vehicles, homes, gadgets, equipment and more.",
    robots: search.page > 1 || Object.keys(search.attr).length > 0 ? { index: false, follow: true } : undefined,
  };
}

/** Moves the visitor to the corrected address, naming what was dropped (FR-022). */
function redirectTo(search: BrowseSearch, ignored: string[], extra: Record<string, string>): never {
  redirect(toHref(search, { ...extra, ...(ignored.length > 0 ? { ignored: ignored.join("|") } : {}) }));
}

function MobileCategoryChips({ search, categories, facets }: { search: BrowseSearch; categories: Category[]; facets?: SearchResult["facets"] }) {
  const counts = new Map(facets?.categories.map((item) => [item.slug, item.count]));
  const chip = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap";
  return (
    <ChipScroller className="flex gap-2 py-1">
      <Link
        href={toHref(withChanges(search, { category: undefined, subcategory: undefined, attr: {} }))}
        scroll={false}
        aria-current={!search.category ? "true" : undefined}
        className={cn(chip, !search.category ? "border-primary bg-primary text-white" : "border-line bg-surface text-ink")}
      >
        All
      </Link>
      {categories.map((category) => {
        const active = category.slug === search.category;
        return (
          <Link
            key={category.slug}
            href={toHref(withChanges(search, { category: category.slug, subcategory: undefined, attr: {} }))}
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={cn(chip, active ? "border-primary bg-primary text-white" : "border-line bg-surface text-ink")}
          >
            <CategoryIcon iconKey={category.iconKey} className="size-4" />
            {category.name}
            <span className={cn("text-xs tabular-nums", active ? "text-white/80" : "text-muted")}>{counts.get(category.slug) ?? 0}</span>
          </Link>
        );
      })}
    </ChipScroller>
  );
}

async function BrowseContent({ searchParams }: { searchParams: PageProps<"/rentals">["searchParams"] }) {
  const raw = (await searchParams) as RawParams;
  const categories = await loadCategories();
  if (!categories) {
    return (
      <div className={cn(CONTAINER, "py-10")}>
        <ResultsError />
      </div>
    );
  }

  // Unknown parameters (tracking etc.) are kept in the address but ignored.
  const extra: Record<string, string> = {};
  const known: RawParams = {};
  for (const [key, value] of Object.entries(raw)) {
    if (KNOWN.test(key)) known[key] = value;
    else if (typeof value === "string") extra[key] = value;
  }
  const notice = typeof known.ignored === "string" ? known.ignored.split("|").filter(Boolean) : [];
  delete known.ignored;

  const { search, ignored } = parseSearch(known, categories);
  // Not canonical (invalid values, empty form fields, attrMin/attrMax from the no-JS form): fix the address.
  const canonical = toHref(search);
  const canonicalQuery = sortedQuery(Object.fromEntries(new URL(canonical, "http://x").searchParams));
  if (ignored.length > 0 || canonicalQuery !== sortedQuery(known)) redirectTo(search, ignored, extra);

  let result: SearchResult | null = null;
  try {
    result = await searchListings(toApiQuery(search));
  } catch (error) {
    // The catalog rejected part of the search: drop the named fields and try the rest.
    if (isApiError(error) && error.status === 422 && error.fieldErrors.length > 0) {
      const next: BrowseSearch = { ...search, attr: { ...search.attr } };
      const labels: string[] = [];
      for (const item of error.fieldErrors) {
        const attr = /^attr\.(.+)$/.exec(item.field);
        if (attr) delete next.attr[attr[1]];
        else (next as unknown as Record<string, unknown>)[item.field] = undefined;
        labels.push(attr ? attr[1] : item.field);
      }
      redirectTo(withChanges(next, {}), labels, extra);
    }
  }

  if (result && result.meta.totalPages > 0 && search.page > result.meta.totalPages) {
    redirectTo({ ...search, page: result.meta.totalPages }, [], extra);
  }

  const chips = activeFilters(search, categories);
  const clearHref = toHref(clearedSearch(search));
  const facets = result?.facets;
  const mode = bookingModeFor(categories, search.category, search.subcategory);

  return (
    <BrowseForm key={canonical}>
      {/* Booking bar: its fields follow how the chosen category is booked. */}
      <section aria-labelledby="browse-title" className="relative isolate overflow-hidden bg-navy">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <Image src={heroPhoto} alt="" fill priority sizes="100vw" placeholder="blur" className="object-cover object-[50%_60%]" />
          <div className="absolute inset-0 bg-navy/[0.55]" />
        </div>
        <div className={cn(CONTAINER, "py-8 sm:py-12")}>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white/85">{searchTitle(search, categories)}</p>
              <h1 id="browse-title" className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {mode.heading}
              </h1>
            </div>
            <Link
              href="/bookings"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-surface px-3.5 text-sm font-semibold text-ink shadow-[var(--shadow-pop)] transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-12 sm:px-5 sm:text-base"
            >
              <ClipboardList aria-hidden="true" className="size-5" />
              My bookings
            </Link>
          </div>
          <BookingBar
            mode={mode}
            q={search.q}
            city={search.city}
            start={search.start}
            end={search.end}
            extraValues={search.attr}
            clearKeywordHref={toHref(withChanges(search, { q: undefined }))}
          />
          {search.view && <input type="hidden" name="view" value={search.view} />}
          <div className="mt-4 lg:hidden">
            <MobileCategoryChips search={search} categories={categories} facets={facets} />
          </div>
        </div>
      </section>

      <div className={cn(CONTAINER, "grid gap-8 py-8 lg:grid-cols-[19rem_minmax(0,1fr)]")}>
        {/* Filters: sidebar on laptops; full-screen panel on phones (CSS toggle, works without JS). */}
        <aside aria-label="Filters" className="lg:self-start">
          <input type="checkbox" id="filters-toggle" className="peer sr-only" />
          <label
            htmlFor="filters-toggle"
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-primary lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filters{chips.length > 0 && ` (${chips.length})`}
          </label>
          <div className="fixed inset-0 z-50 hidden overflow-y-auto bg-surface p-5 peer-checked:block lg:static lg:z-auto lg:block lg:overflow-visible lg:rounded-[var(--radius-card)] lg:border lg:border-line lg:p-6 lg:shadow-[var(--shadow-card)]">
            <FiltersPanel
              search={search}
              categories={categories}
              facets={facets}
              activeCount={chips.length}
              exclude={mode.extras.map((extra) => extra.key)}
            />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            {result ? <ResultsCount total={result.meta.totalItems} page={search.page} /> : <div />}
            <div className="flex flex-wrap items-center gap-3">
              <ViewToggle search={search} />
              <SortSelect search={search} />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {notice.length > 0 && <Notice>Some filters in the link were adjusted or ignored: {notice.join(", ")}.</Notice>}
            {(search.start || search.end) && (
              <Notice>
                {mode.startLabel} {describeDate(search.start)} to {mode.endLabel.toLowerCase()} {describeDate(search.end)} is
                saved with your search. Availability by date is coming soon, so results aren&apos;t filtered by date yet.
              </Notice>
            )}
            <FilterChips chips={chips} clearHref={clearHref} />
          </div>

          <div className="mt-6">
            <ResultsRegion>
              {!result ? (
                <ResultsError />
              ) : result.data.length === 0 ? (
                <EmptyResults chips={chips} clearHref={clearHref} />
              ) : (
                <>
                  <ResultsGrid listings={result.data} view={search.view} />
                  <Pagination search={search} totalPages={result.meta.totalPages} />
                </>
              )}
            </ResultsRegion>
          </div>
        </div>
      </div>
    </BrowseForm>
  );
}

function BrowseSkeleton() {
  return (
    <div aria-busy="true">
      <span role="status" className="sr-only">
        Loading rentals…
      </span>
      <div className="bg-navy">
        <div className={cn(CONTAINER, "py-8 sm:py-12")}>
          <Skeleton className="h-4 w-40 bg-white/15" />
          <Skeleton className="mt-2 mb-5 h-10 w-72 bg-white/15 sm:h-12" />
          <Skeleton className="h-32 w-full rounded-xl bg-white/15 lg:h-[5.5rem]" />
        </div>
      </div>
      <div className={cn(CONTAINER, "grid gap-8 py-8 lg:grid-cols-[19rem_minmax(0,1fr)]")} aria-hidden="true">
        <div className="hidden flex-col gap-3 lg:flex">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
        <div>
          <Skeleton className="h-8 w-48" />
          <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <li key={index}>
                <ListingCardSkeleton />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Browse rentals (spec 002-browse-page): the whole search lives in the address. */
export default function RentalsPage({ searchParams }: PageProps<"/rentals">) {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseContent searchParams={searchParams} />
    </Suspense>
  );
}
