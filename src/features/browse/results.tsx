import Link from "next/link";
import { ChevronLeft, ChevronRight, Info, LayoutGrid, List, SearchX, X } from "lucide-react";
import { ListingCard } from "@/components/marketplace/listing-card";
import { ListingRow } from "@/components/marketplace/listing-row";
import { RetryButton } from "@/components/shared/retry-button";
import type { SearchResult } from "@/services/catalog";
import { cn } from "@/lib/utils";
import { PAGE_SIZE, SORT_LABELS, toHref, type BrowseSearch, type FilterChip, type Sort } from "./search";

const PILL_LINK =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface pr-2 pl-3 text-sm font-medium text-ink transition-colors hover:border-navy/30 hover:bg-subtle";

export function FilterChips({ chips, clearHref }: { chips: FilterChip[]; clearHref: string }) {
  if (chips.length === 0) return null;
  return (
    <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={chip.href + chip.label}>
          <Link href={chip.href} scroll={false} className={PILL_LINK}>
            {chip.label}
            <X aria-hidden="true" className="size-3.5 text-muted" />
            <span className="sr-only">(remove filter)</span>
          </Link>
        </li>
      ))}
      <li>
        <Link href={clearHref} scroll={false} className="px-1 text-sm font-semibold text-primary hover:underline">
          Clear all
        </Link>
      </li>
    </ul>
  );
}

/** Sort options for the current search (FR-011). */
export function SortSelect({ search }: { search: BrowseSearch }) {
  const options: Sort[] = [
    ...(search.q ? (["relevance"] as const) : []),
    ...(search.lat !== undefined ? (["distance"] as const) : []),
    "price",
    "-price",
    "-rating",
    "-publishedAt",
  ];
  const current = search.sort ?? (search.q ? "relevance" : search.lat !== undefined ? "distance" : "-publishedAt");
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="shrink-0">Sort by</span>
      <select
        name="sort"
        defaultValue={current}
        className="h-10 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-ink outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {SORT_LABELS[option]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
function pageList(current: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((page) => page >= 1 && page <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push("gap");
    result.push(page);
  });
  return result;
}

export function Pagination({ search, totalPages }: { search: BrowseSearch; totalPages: number }) {
  if (totalPages <= 1) return null;
  const href = (page: number) => toHref({ ...search, page });
  const arrow = "inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold";
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1">
      {search.page > 1 ? (
        <Link href={href(search.page - 1)} className={cn(arrow, "text-ink hover:bg-subtle")} rel="prev">
          <ChevronLeft aria-hidden="true" className="size-4" /> Previous
        </Link>
      ) : (
        <span className={cn(arrow, "text-muted/50")} aria-hidden="true">
          <ChevronLeft className="size-4" /> Previous
        </span>
      )}
      <ul className="flex items-center gap-1">
        {pageList(search.page, totalPages).map((page, index) =>
          page === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted">
              …
            </li>
          ) : (
            <li key={page}>
              <Link
                href={href(page)}
                aria-current={page === search.page ? "page" : undefined}
                aria-label={`Page ${page}`}
                className={cn(
                  "inline-flex size-10 items-center justify-center rounded-lg text-sm font-semibold tabular-nums",
                  page === search.page ? "bg-navy text-white" : "text-ink hover:bg-subtle",
                )}
              >
                {page}
              </Link>
            </li>
          ),
        )}
      </ul>
      {search.page < totalPages ? (
        <Link href={href(search.page + 1)} className={cn(arrow, "text-ink hover:bg-subtle")} rel="next">
          Next <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span className={cn(arrow, "text-muted/50")} aria-hidden="true">
          Next <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary-soft px-3.5 py-2.5 text-sm text-navy">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function ResultsGrid({ listings, view }: { listings: SearchResult["data"]; view?: "list" }) {
  if (view === "list") {
    return (
      <ul className="flex flex-col gap-4">
        {listings.map((listing, index) => (
          <li key={listing.id}>
            <ListingRow listing={listing} preload={index === 0} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
      {listings.map((listing, index) => (
        <li key={listing.id}>
          <ListingCard listing={listing} preload={index === 0} />
        </li>
      ))}
    </ul>
  );
}

export function EmptyResults({ chips, clearHref }: { chips: FilterChip[]; clearHref: string }) {
  return (
    <div role="status" className="rounded-[var(--radius-card)] border border-line bg-surface px-6 py-12 text-center">
      <SearchX aria-hidden="true" className="mx-auto size-10 text-muted" />
      <h2 className="mt-4 text-lg font-bold text-navy">No rentals match your search</h2>
      <p className="mt-1 text-sm text-muted">Try removing a filter{chips.length > 1 ? " or two" : ""}, or browse everything.</p>
      {chips.length > 0 && (
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {chips.map((chip) => (
            <li key={chip.href + chip.label}>
              <Link href={chip.href} scroll={false} className={PILL_LINK}>
                Remove “{chip.label}”
                <X aria-hidden="true" className="size-3.5 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href={clearHref}
        className="mt-6 inline-flex h-11 items-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-primary"
      >
        Clear all filters
      </Link>
    </div>
  );
}

export function ResultsError() {
  return (
    <div role="alert" className="rounded-[var(--radius-card)] border border-line bg-surface px-6 py-12 text-center">
      <h2 className="text-lg font-bold text-navy">We couldn&apos;t load rentals</h2>
      <p className="mt-1 mb-5 text-sm text-muted">Something went wrong on our side. Your filters are still here.</p>
      <RetryButton className="h-11 px-5" />
    </div>
  );
}

/** "128 rentals" heading plus "1–20 of 128", announced when it changes (FR-006, US5 AS4). */
export function ResultsCount({ total, page }: { total: number; page: number }) {
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  return (
    <div aria-live="polite">
      <h2 className="text-xl font-bold text-navy sm:text-2xl">
        {total.toLocaleString("en-PH")} {total === 1 ? "rental" : "rentals"} found
      </h2>
      {total > 0 && (
        <p className="text-sm text-muted">
          Showing {from}–{to} of {total.toLocaleString("en-PH")}
        </p>
      )}
    </div>
  );
}


/** Grid / List switch; the choice is kept in the address (`view=list`). */
export function ViewToggle({ search }: { search: BrowseSearch }) {
  const item = "inline-flex h-10 items-center gap-1.5 px-3 text-sm font-semibold transition-colors";
  const options = [
    { label: "Grid", icon: LayoutGrid, view: undefined, href: toHref({ ...search, view: undefined }) },
    { label: "List", icon: List, view: "list" as const, href: toHref({ ...search, view: "list" }) },
  ];
  return (
    <div role="group" aria-label="Results layout" className="inline-flex overflow-hidden rounded-lg border border-line bg-surface">
      {options.map((option) => {
        const active = search.view === option.view;
        return (
          <Link
            key={option.label}
            href={option.href}
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={cn(item, active ? "bg-navy text-white" : "text-ink hover:bg-subtle")}
          >
            <option.icon aria-hidden="true" className="size-4" />
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}
