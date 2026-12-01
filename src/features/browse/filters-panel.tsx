import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Star, X } from "lucide-react";
import type { Category } from "@/lib/api/types";
import type { SearchResult } from "@/services/catalog";
import { cn } from "@/lib/utils";
import { NearMeButton } from "./near-me";
import {
  DEFAULT_RADIUS_KM,
  PRICE_UNITS,
  RADIUS_OPTIONS,
  RATING_OPTIONS,
  UNIT_LABELS,
  clearedSearch,
  filterableAttributes,
  toHref,
  type BrowseSearch,
} from "./search";

type Facets = SearchResult["facets"];

const LABEL = "text-[11px] font-bold tracking-wider text-muted uppercase";
const INPUT =
  "h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-muted/70 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20";
const CHIP =
  "inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors select-none peer-[:not(:checked)]:hover:bg-subtle peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary";
const ROW =
  "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink transition-colors hover:bg-subtle has-focus-visible:outline-2 has-focus-visible:outline-primary";
const CHECK = "size-4 shrink-0 accent-[var(--color-navy)]";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <legend className={cn(LABEL, "float-left mb-3 w-full")}>{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

/** A section that folds away (design reference: chevron sections); open when it holds an active filter. */
function Collapsible({ title, open, children }: { title: string; open: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-t border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-3 [&::-webkit-details-marker]:hidden">
        <span className={LABEL}>{title}</span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <fieldset className="pb-5">
        <legend className="sr-only">{title}</legend>
        {children}
      </fieldset>
    </details>
  );
}

function ChipRadio({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="relative">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="peer sr-only" />
      <span className={CHIP}>{label}</span>
    </label>
  );
}

/** Price distribution for the chosen unit (FR-009): bars inside the chosen range are dark. */
function PriceHistogram({ price, search }: { price: Facets["price"]; search: BrowseSearch }) {
  const max = Math.max(1, ...price.buckets.map((bucket) => bucket.count));
  if (price.buckets.length === 0) return null;
  const inRange = (from: number, to: number) =>
    (search.minPrice === undefined || to >= search.minPrice) && (search.maxPrice === undefined || from <= search.maxPrice);
  return (
    <div aria-hidden="true" className="mb-3 flex h-14 items-end gap-0.5">
      {price.buckets.map((bucket) => (
        <span
          key={bucket.from}
          title={`₱${bucket.from.toLocaleString("en-PH")}–₱${bucket.to.toLocaleString("en-PH")}: ${bucket.count}`}
          className={cn("flex-1 rounded-t-sm", inRange(bucket.from, bucket.to) ? "bg-navy" : "bg-line")}
          style={{ height: `${Math.max(6, (bucket.count / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

interface FiltersPanelProps {
  search: BrowseSearch;
  categories: Category[];
  facets?: Facets;
  activeCount: number;
  /** Attribute keys already shown in the booking bar (kept out of the panel to avoid duplicates). */
  exclude?: string[];
}

/** Every filter as plain form controls of the browse form (FR-009). */
export function FiltersPanel({ search, categories, facets, activeCount, exclude = [] }: FiltersPanelProps) {
  const counts = new Map(facets?.categories.map((item) => [item.slug, item.count]));
  const category = categories.find((item) => item.slug === search.category);
  const attributes = filterableAttributes(categories, search.category, search.subcategory).filter(
    (attribute) => !exclude.includes(attribute.key),
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-navy">
          Filter by{activeCount > 0 && <span className="ml-1.5 font-semibold text-muted">({activeCount})</span>}
        </h2>
        <div className="flex items-center gap-1">
          {activeCount > 0 && (
            <Link href={toHref(clearedSearch(search))} scroll={false} className="text-sm font-semibold text-primary hover:underline">
              Reset all
            </Link>
          )}
          <label htmlFor="filters-toggle" className="ml-2 inline-flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-subtle lg:hidden">
            <X aria-hidden="true" className="size-5" />
            <span className="sr-only">Close filters</span>
          </label>
        </div>
      </div>

      <Section title="Category">
        <label htmlFor="filter-category" className="sr-only">
          Category
        </label>
        <select id="filter-category" name="category" defaultValue={search.category ?? ""} className={cn(INPUT, "font-medium")}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name} ({counts.get(item.slug) ?? 0})
            </option>
          ))}
        </select>
      </Section>

      {category && category.subcategories.length > 0 && (
        <Section title={`${category.name} type`}>
          <label htmlFor="filter-subcategory" className="sr-only">
            {category.name} type
          </label>
          <select id="filter-subcategory" name="subcategory" defaultValue={search.subcategory ?? ""} className={INPUT}>
            <option value="">Any type</option>
            {category.subcategories.map((sub) => (
              <option key={sub.slug} value={sub.slug}>
                {sub.name}
              </option>
            ))}
          </select>
        </Section>
      )}

      <Collapsible title="Location" open={Boolean(search.city) || search.lat !== undefined}>
        <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="filter-city">
          City
        </label>
        <input id="filter-city" name="city" defaultValue={search.city ?? ""} placeholder="e.g. Cebu City" maxLength={80} className={INPUT} />
        <div className="mt-3">
          {search.lat !== undefined ? (
            <>
              <input type="hidden" name="lat" value={search.lat} />
              <input type="hidden" name="lng" value={search.lng} />
              <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="filter-radius">
                Distance from you
              </label>
              <select id="filter-radius" name="radiusKm" defaultValue={search.radiusKm ?? DEFAULT_RADIUS_KM} className={INPUT}>
                {RADIUS_OPTIONS.map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
              </select>
            </>
          ) : (
            <NearMeButton />
          )}
        </div>
      </Collapsible>

      <Collapsible title="Price" open={search.unit !== undefined || search.minPrice !== undefined || search.maxPrice !== undefined}>
        <label htmlFor="filter-unit" className="sr-only">
          Price per
        </label>
        <select id="filter-unit" name="unit" defaultValue={search.unit ?? "any"} className={cn(INPUT, "mb-3")}>
          <option value="any">Any rental period</option>
          {PRICE_UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {UNIT_LABELS[unit]}
            </option>
          ))}
        </select>
        {facets && <PriceHistogram price={facets.price} search={search} />}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-muted">
            From (₱)
            <input
              name="minPrice"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={search.minPrice ?? ""}
              placeholder={facets ? String(facets.price.min) : "0"}
              className={cn(INPUT, "mt-1")}
            />
          </label>
          <label className="text-xs font-medium text-muted">
            To (₱)
            <input
              name="maxPrice"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              defaultValue={search.maxPrice ?? ""}
              placeholder={facets ? String(facets.price.max) : "Any"}
              className={cn(INPUT, "mt-1")}
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-muted">
          Prices {search.unit ? UNIT_LABELS[search.unit].toLowerCase() : "per day"}, in whole pesos.
        </p>
      </Collapsible>

      {attributes.map((attribute) => {
        const value = search.attr[attribute.key] ?? "";
        const name = `attr[${attribute.key}]`;
        if (attribute.type === "SINGLE_SELECT") {
          return (
            <Collapsible key={attribute.key} open={Boolean(value)} title={attribute.label}>
              <div className="flex flex-wrap gap-2">
                <ChipRadio name={name} value="" label="Any" checked={!value} />
                {attribute.options?.map((option) => (
                  <ChipRadio key={option.value} name={name} value={option.value} label={option.label} checked={value === option.value} />
                ))}
              </div>
            </Collapsible>
          );
        }
        if (attribute.type === "MULTI_SELECT") {
          const chosen = new Set(value.split(","));
          return (
            <Collapsible key={attribute.key} open={Boolean(value)} title={attribute.label}>
              <div className="grid grid-cols-2 gap-x-2">
                {attribute.options?.map((option) => (
                  <label key={option.value} className={ROW}>
                    <input type="checkbox" name={name} value={option.value} defaultChecked={chosen.has(option.value)} className={CHECK} />
                    <span className="min-w-0">{option.label}</span>
                  </label>
                ))}
              </div>
            </Collapsible>
          );
        }
        if (attribute.type === "BOOLEAN") {
          return (
            <Collapsible key={attribute.key} open={Boolean(value)} title={attribute.label}>
              <label className={ROW}>
                <input type="checkbox" name={name} value="true" defaultChecked={value === "true"} className={CHECK} />
                <span>{attribute.label}</span>
              </label>
            </Collapsible>
          );
        }
        const [low = "", high = ""] = value.split("..");
        return (
          <Collapsible key={attribute.key} open={Boolean(value)} title={attribute.unit && attribute.unit.toLowerCase() !== attribute.label.toLowerCase() ? `${attribute.label} (${attribute.unit})` : attribute.label}>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-medium text-muted">
                Min
                <input name={`attrMin[${attribute.key}]`} type="number" inputMode="decimal" min={0} defaultValue={low} className={cn(INPUT, "mt-1")} />
              </label>
              <label className="text-xs font-medium text-muted">
                Max
                <input name={`attrMax[${attribute.key}]`} type="number" inputMode="decimal" min={0} defaultValue={high} className={cn(INPUT, "mt-1")} />
              </label>
            </div>
          </Collapsible>
        );
      })}

      <Collapsible title="Rating" open={search.minRating !== undefined}>
        <div className="flex flex-wrap gap-2">
          <ChipRadio name="minRating" value="" label="Any" checked={search.minRating === undefined} />
          {RATING_OPTIONS.map((rating) => (
            <label key={rating} className="relative">
              <input type="radio" name="minRating" value={rating} defaultChecked={search.minRating === rating} className="peer sr-only" />
              <span className={CHIP}>
                <Star aria-hidden="true" className="mr-1 size-3.5 fill-current" />
                {rating}+
              </span>
            </label>
          ))}
        </div>
      </Collapsible>

      <Collapsible title="More" open={search.verifiedOnly || search.availableNow}>
        <label className={ROW}>
          <input type="checkbox" name="verifiedOnly" value="true" defaultChecked={search.verifiedOnly} className={CHECK} />
          <span>Verified providers only</span>
        </label>
        <label className={ROW}>
          <input type="checkbox" name="availableNow" value="true" defaultChecked={search.availableNow} className={CHECK} />
          <span>Available now</span>
        </label>
      </Collapsible>

      {/* Phones: pinned to the bottom of the full-screen panel. Laptops apply each change at once. */}
      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface p-4 lg:hidden">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-navy text-sm font-semibold text-white transition-colors hover:bg-primary"
        >
          Show results
        </button>
      </div>
    </div>
  );
}
