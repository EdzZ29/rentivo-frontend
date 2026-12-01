import type { Category } from "@/lib/api/types";

/**
 * The browse search (spec 002-browse-page FR-001): parsed from the address, cleaned, turned into
 * the catalog query, and turned back into canonical links. Pure: used on the server and the client.
 */

export const PAGE_SIZE = 20;
export const RADIUS_OPTIONS = [1, 5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 10;
export const RATING_OPTIONS = [3, 4, 4.5] as const;
export const PRICE_UNITS = ["hour", "day", "week", "month"] as const;
export type PriceUnitParam = (typeof PRICE_UNITS)[number];
export const SORTS = ["relevance", "distance", "price", "-price", "-rating", "-publishedAt"] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = {
  relevance: "Relevance",
  distance: "Distance",
  price: "Price: low to high",
  "-price": "Price: high to low",
  "-rating": "Top rated",
  "-publishedAt": "Newest",
};

export const UNIT_LABELS: Record<PriceUnitParam, string> = { hour: "Per hour", day: "Per day", week: "Per week", month: "Per month" };

const LIMITS = { q: 100, city: 80 } as const;

export interface BrowseSearch {
  q?: string;
  category?: string;
  subcategory?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  unit?: PriceUnitParam;
  minPrice?: number;
  maxPrice?: number;
  /** Attribute filters in catalog form: `a,b` (any of), `5..7` (range), `true`, single value. */
  attr: Record<string, string>;
  minRating?: number;
  verifiedOnly: boolean;
  availableNow: boolean;
  sort?: Sort;
  page: number;
  start?: string;
  end?: string;
  /** Results layout: cards in a grid (default) or one row per rental. */
  view?: "list";
}

export type RawParams = Record<string, string | string[] | undefined>;

export interface ParsedSearch {
  search: BrowseSearch;
  /** Human labels of filters that were dropped or corrected (shown as a notice). */
  ignored: string[];
}

type FilterAttribute = Category["attributes"][number];

const first = (value: string | string[] | undefined): string | undefined =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

const all = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value : value === undefined ? [] : [value]).flatMap((item) =>
    item.split(",").map((part) => part.trim()).filter(Boolean),
  );

const isTrue = (value: string | undefined) => value === "true" || value === "1" || value === "on";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM`; a separate time field fills in a missing time. */
const dateTime = (value: string | undefined, time: string | undefined): string | undefined => {
  if (!value) return undefined;
  const [date, own] = value.split("T");
  if (!DATE.test(date)) return undefined;
  const clock = own ?? time;
  return clock && TIME.test(clock) ? `${date}T${clock}` : date;
};
const round3 = (value: number) => Math.round(value * 1000) / 1000;
const wholeNumber = (value: string | undefined): number | null | undefined => {
  if (value === undefined) return undefined;
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
};

/** The filterable attributes for a category (and its subcategory, when chosen). */
export function filterableAttributes(categories: Category[], categorySlug?: string, subcategorySlug?: string): FilterAttribute[] {
  const category = categories.find((item) => item.slug === categorySlug);
  if (!category) return [];
  const sub = category.subcategories.find((item) => item.slug === subcategorySlug);
  const byKey = new Map<string, FilterAttribute>();
  for (const attribute of [...category.attributes, ...(sub?.attributes ?? [])]) {
    if (attribute.filterable && attribute.type !== "TEXT") byKey.set(attribute.key, attribute);
  }
  return [...byKey.values()];
}

/** Cleans one attribute value for its type; null when invalid. */
function cleanAttributeValue(attribute: FilterAttribute, values: string[], min?: string, max?: string): string | null | undefined {
  const options = new Set((attribute.options ?? []).map((option) => option.value));
  switch (attribute.type) {
    case "SINGLE_SELECT":
      if (values.length === 0) return undefined;
      return values.length === 1 && options.has(values[0]) ? values[0] : null;
    case "MULTI_SELECT":
      if (values.length === 0) return undefined;
      return values.every((value) => options.has(value)) ? [...new Set(values)].join(",") : null;
    case "BOOLEAN":
      if (values.length === 0) return undefined;
      return values[0] === "true" ? "true" : values[0] === "false" ? "false" : null;
    case "NUMBER": {
      let [low, high] = [min ?? "", max ?? ""];
      if (values.length > 0) {
        const match = /^(\d*(?:\.\d+)?)\.\.(\d*(?:\.\d+)?)$/.exec(values[0]);
        if (!match) return /^\d+(\.\d+)?$/.test(values[0]) ? `${values[0]}..${values[0]}` : null;
        [, low, high] = match;
      }
      low = low.trim();
      high = high.trim();
      if (!low && !high) return undefined;
      if ((low && !/^\d+(\.\d+)?$/.test(low)) || (high && !/^\d+(\.\d+)?$/.test(high))) return null;
      if (low && high && Number(low) > Number(high)) [low, high] = [high, low];
      return `${low}..${high}`;
    }
    default:
      return null;
  }
}

/**
 * Reads the search from the address and drops or corrects anything invalid (US4, FR-022): unknown
 * category, subcategory outside its category, attribute filters for another category, radius
 * without a location, min price above max price (swapped), bad page or sort, and so on.
 */
export function parseSearch(raw: RawParams, categories: Category[]): ParsedSearch {
  const ignored: string[] = [];
  const search: BrowseSearch = { attr: {}, verifiedOnly: false, availableNow: false, page: 1 };

  const q = first(raw.q);
  if (q) search.q = q.slice(0, LIMITS.q);
  const city = first(raw.city);
  if (city) search.city = city.slice(0, LIMITS.city);

  const categorySlug = first(raw.category);
  const category = categories.find((item) => item.slug === categorySlug);
  if (categorySlug && !category) ignored.push("Category");
  if (category) search.category = category.slug;

  const subcategorySlug = first(raw.subcategory);
  if (subcategorySlug) {
    if (category?.subcategories.some((item) => item.slug === subcategorySlug)) search.subcategory = subcategorySlug;
    else ignored.push("Subcategory");
  }

  // Location: both coordinates, rounded to ~100 m (FR-015).
  const lat = Number(first(raw.lat));
  const lng = Number(first(raw.lng));
  const hasLat = first(raw.lat) !== undefined;
  const hasLng = first(raw.lng) !== undefined;
  if (hasLat || hasLng) {
    if (hasLat && hasLng && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      search.lat = round3(lat);
      search.lng = round3(lng);
    } else {
      ignored.push("Location");
    }
  }
  const radius = first(raw.radiusKm);
  if (radius !== undefined) {
    const value = Number(radius);
    if (search.lat === undefined) ignored.push("Distance");
    else if ((RADIUS_OPTIONS as readonly number[]).includes(value)) search.radiusKm = value;
    else ignored.push("Distance");
  }
  if (search.lat !== undefined && search.radiusKm === undefined) search.radiusKm = DEFAULT_RADIUS_KM;

  // Price: unit, then whole-peso range; a range without a unit means per day.
  const unit = first(raw.unit);
  if (unit && unit !== "any") {
    if ((PRICE_UNITS as readonly string[]).includes(unit)) search.unit = unit as PriceUnitParam;
    else ignored.push("Price unit");
  }
  let min = wholeNumber(first(raw.minPrice));
  let max = wholeNumber(first(raw.maxPrice));
  if (min === null || max === null) ignored.push("Price");
  if (min === null) min = undefined;
  if (max === null) max = undefined;
  if (min !== undefined && max !== undefined && min > max) {
    [min, max] = [max, min];
    ignored.push("Price (min and max swapped)");
  }
  if (min !== undefined) search.minPrice = min;
  if (max !== undefined) search.maxPrice = max;
  if ((min !== undefined || max !== undefined) && !search.unit) search.unit = "day";

  // Attribute filters: `attr[key]` (canonical), or `attrMin[key]` / `attrMax[key]` from the form.
  const attributes = new Map(filterableAttributes(categories, search.category, search.subcategory).map((a) => [a.key, a]));
  const keys = new Set<string>();
  for (const name of Object.keys(raw)) {
    const match = /^attr(?:Min|Max)?\[([A-Za-z0-9_]{1,40})\]$/.exec(name);
    if (match) keys.add(match[1]);
  }
  for (const key of keys) {
    const attribute = attributes.get(key);
    const values = all(raw[`attr[${key}]`]);
    const low = first(raw[`attrMin[${key}]`]);
    const high = first(raw[`attrMax[${key}]`]);
    if (!attribute) {
      if (values.length > 0 || low || high) ignored.push(search.category ? `Filter "${key}"` : "Category filters");
      continue;
    }
    const value = cleanAttributeValue(attribute, values, low, high);
    if (value === null) ignored.push(attribute.label);
    else if (value !== undefined) search.attr[key] = value;
  }

  const rating = first(raw.minRating);
  if (rating !== undefined) {
    if ((RATING_OPTIONS as readonly number[]).includes(Number(rating))) search.minRating = Number(rating);
    else ignored.push("Rating");
  }
  search.verifiedOnly = isTrue(first(raw.verifiedOnly));
  search.availableNow = isTrue(first(raw.availableNow));

  const sort = first(raw.sort);
  if (sort) {
    const valid =
      (SORTS as readonly string[]).includes(sort) &&
      !(sort === "relevance" && !search.q) &&
      !(sort === "distance" && search.lat === undefined);
    if (valid) search.sort = sort as Sort;
    else ignored.push("Sort");
  }

  const page = first(raw.page);
  if (page !== undefined) {
    if (/^\d{1,5}$/.test(page) && Number(page) >= 1) search.page = Number(page);
    else ignored.push("Page");
  }

  // Dates, optionally with a time: `start=2026-12-03T10:00`, or `start` + `startTime` from the form.
  const start = dateTime(first(raw.start), first(raw.startTime));
  const end = dateTime(first(raw.end), first(raw.endTime));
  if (start) search.start = start;
  if (end && (!search.start || end > search.start)) search.end = end;

  const view = first(raw.view);
  if (view === "list") search.view = "list";
  else if (view && view !== "grid") ignored.push("View");

  return { search, ignored: [...new Set(ignored)] };
}

/** The catalog query (`GET /listings`) for a search. */
export function toApiQuery(search: BrowseSearch) {
  return {
    q: search.q,
    category: search.category,
    subcategory: search.subcategory,
    city: search.city,
    lat: search.lat,
    lng: search.lng,
    radiusKm: search.lat !== undefined ? search.radiusKm : undefined,
    unit: search.unit,
    minPrice: search.minPrice,
    maxPrice: search.maxPrice,
    attr: search.attr,
    minRating: search.minRating,
    verifiedOnly: search.verifiedOnly || undefined,
    availableNow: search.availableNow || undefined,
    sort: search.sort,
    page: search.page,
    pageSize: PAGE_SIZE,
  };
}

/** The canonical `/rentals?…` address for a search (page 1 is omitted). */
export function toHref(search: BrowseSearch, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };
  set("q", search.q);
  set("category", search.category);
  set("subcategory", search.subcategory);
  set("city", search.city);
  set("lat", search.lat);
  set("lng", search.lng);
  if (search.lat !== undefined && search.radiusKm !== DEFAULT_RADIUS_KM) set("radiusKm", search.radiusKm);
  set("unit", search.unit);
  set("minPrice", search.minPrice);
  set("maxPrice", search.maxPrice);
  for (const key of Object.keys(search.attr).sort()) set(`attr[${key}]`, search.attr[key]);
  set("minRating", search.minRating);
  if (search.verifiedOnly) set("verifiedOnly", "true");
  if (search.availableNow) set("availableNow", "true");
  set("sort", search.sort);
  set("start", search.start);
  set("end", search.end);
  if (search.view) set("view", search.view);
  if (search.page > 1) set("page", search.page);
  for (const [key, value] of Object.entries(extra)) set(key, value);
  const query = params.toString();
  return query ? `/rentals?${query}` : "/rentals";
}

/** A copy of `search` with `patch` applied, back on page 1 (any filter change resets the page). */
export function withChanges(search: BrowseSearch, patch: Partial<BrowseSearch>): BrowseSearch {
  const next: BrowseSearch = { ...search, attr: { ...search.attr }, ...patch, page: patch.page ?? 1 };
  if (next.sort === "relevance" && !next.q) next.sort = undefined;
  if (next.sort === "distance" && next.lat === undefined) next.sort = undefined;
  return next;
}

export interface FilterChip {
  label: string;
  href: string;
}

/** One removable chip per active filter (FR-012). The keyword and sort are not chips. */
export function activeFilters(search: BrowseSearch, categories: Category[]): FilterChip[] {
  const chips: FilterChip[] = [];
  const category = categories.find((item) => item.slug === search.category);
  const add = (label: string, patch: Partial<BrowseSearch>) => chips.push({ label, href: toHref(withChanges(search, patch)) });

  if (category) add(category.name, { category: undefined, subcategory: undefined, attr: {} });
  if (search.subcategory) {
    const sub = category?.subcategories.find((item) => item.slug === search.subcategory);
    add(sub?.name ?? search.subcategory, { subcategory: undefined });
  }
  if (search.city) add(search.city, { city: undefined });
  if (search.lat !== undefined) add(`Within ${search.radiusKm ?? DEFAULT_RADIUS_KM} km of you`, { lat: undefined, lng: undefined, radiusKm: undefined });
  if (search.minPrice !== undefined || search.maxPrice !== undefined) {
    const unit = search.unit ? ` ${UNIT_LABELS[search.unit].toLowerCase()}` : "";
    const range =
      search.minPrice !== undefined && search.maxPrice !== undefined
        ? `₱${search.minPrice.toLocaleString("en-PH")}–₱${search.maxPrice.toLocaleString("en-PH")}`
        : search.minPrice !== undefined
          ? `From ₱${search.minPrice.toLocaleString("en-PH")}`
          : `Up to ₱${(search.maxPrice ?? 0).toLocaleString("en-PH")}`;
    add(`${range}${unit}`, { minPrice: undefined, maxPrice: undefined });
  } else if (search.unit) {
    add(UNIT_LABELS[search.unit], { unit: undefined });
  }
  const attributes = new Map(filterableAttributes(categories, search.category, search.subcategory).map((a) => [a.key, a]));
  for (const [key, value] of Object.entries(search.attr)) {
    const attribute = attributes.get(key);
    const optionLabel = (v: string) => attribute?.options?.find((option) => option.value === v)?.label ?? v;
    let text = value;
    if (attribute?.type === "BOOLEAN") text = value === "true" ? "Yes" : "No";
    else if (attribute?.type === "NUMBER") {
      const [low, high] = value.split("..");
      const unit = attribute.unit ? ` ${attribute.unit}` : "";
      text = low && high ? (low === high ? `${low}${unit}` : `${low}–${high}${unit}`) : low ? `${low}+${unit}` : `Up to ${high}${unit}`;
    } else text = value.split(",").map(optionLabel).join(", ");
    const rest = { ...search.attr };
    delete rest[key];
    add(`${attribute?.label ?? key}: ${text}`, { attr: rest });
  }
  if (search.minRating !== undefined) add(`${search.minRating}+ stars`, { minRating: undefined });
  if (search.verifiedOnly) add("Verified providers", { verifiedOnly: false });
  if (search.availableNow) add("Available now", { availableNow: false });
  return chips;
}

/** "Clear all": every filter off; the keyword stays (FR-012). */
export function clearedSearch(search: BrowseSearch): BrowseSearch {
  return withChanges(
    { attr: {}, verifiedOnly: false, availableNow: false, page: 1 },
    { q: search.q, sort: search.sort, start: search.start, end: search.end, view: search.view },
  );
}

/** Canonical query string of an address, for "is this already canonical?" checks. */
export function sortedQuery(raw: RawParams): string {
  const pairs: string[] = [];
  for (const [key, value] of Object.entries(raw)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) pairs.push(`${key}=${item}`);
  }
  return pairs.sort().join("&");
}

/** Page title for a search (FR-004). */
export function searchTitle(search: BrowseSearch, categories: Category[]): string {
  const category = categories.find((item) => item.slug === search.category);
  const sub = category?.subcategories.find((item) => item.slug === search.subcategory);
  const what = sub?.name ?? category?.name;
  if (what && search.city) return `${what} in ${search.city}`;
  if (what) return `${what} for rent`;
  if (search.q && search.city) return `Rentals for "${search.q}" in ${search.city}`;
  if (search.q) return `Rentals for "${search.q}"`;
  if (search.city) return `Rentals in ${search.city}`;
  return "Browse rentals";
}
