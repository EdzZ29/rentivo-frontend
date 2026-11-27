"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Browse page that receives the search (URL contract: contracts/ui-contract.md). */
export const SEARCH_ACTION = "/rentals";

/** Field limits from data-model.md "Search request" (q matches the contract's maxLength). */
export const SEARCH_LIMITS = { q: 100, city: 80 } as const;

export const SEARCH_PARAMS = ["q", "category", "city", "start", "end"] as const;
export type SearchValues = Partial<Record<(typeof SEARCH_PARAMS)[number], string>>;

export interface SearchError {
  field: "start" | "end";
  message: string;
}

/** Today as YYYY-MM-DD in the visitor's time zone. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Date rules (FR-009): pick-up not in the past; return after pick-up. Dates are YYYY-MM-DD. */
export function validateSearch(values: SearchValues, today: string): SearchError | null {
  const { start, end } = values;
  if (start && start < today) return { field: "start", message: "Pick-up date can't be in the past." };
  if (end && end < today) return { field: "end", message: "Return date can't be in the past." };
  if (start && end && end <= start) return { field: "end", message: "Return date must be after the pick-up date." };
  return null;
}

/** `/rentals?…` with trimmed values; empty values are omitted (FR-009). */
export function buildSearchHref(values: SearchValues): string {
  const params = new URLSearchParams();
  for (const key of SEARCH_PARAMS) {
    const value = values[key]?.trim();
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${SEARCH_ACTION}?${query}` : SEARCH_ACTION;
}

interface SearchFormProps {
  /** Category choices (server-rendered from live categories; omitted when unavailable). */
  categoryField?: ReactNode;
  /** `<datalist>` of city suggestions, referenced by the city input. */
  cityOptions?: ReactNode;
  /** Id of the datalist rendered by `cityOptions`. */
  cityListId?: string;
}

const fieldClass = "h-11 rounded-xl border-line bg-canvas text-sm transition-colors hover:border-input focus-visible:bg-surface";
const labelClass = "text-xs font-semibold text-muted";
const iconClass = "pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted";

/**
 * Hero search form. A plain GET form to /rentals that works without JavaScript (FR-010); with
 * JavaScript it validates dates inline and navigates without empty parameters (FR-009).
 */
export function SearchForm({ categoryField, cityOptions, cityListId }: SearchFormProps) {
  const router = useRouter();
  const [error, setError] = useState<SearchError | null>(null);
  const errorId = useId();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values: SearchValues = {};
    for (const key of SEARCH_PARAMS) {
      const value = data.get(key);
      if (typeof value === "string") values[key] = value;
    }
    const problem = validateSearch(values, todayIso());
    setError(problem);
    if (problem) {
      (form.elements.namedItem(problem.field) as HTMLInputElement | null)?.focus();
      return;
    }
    router.push(buildSearchHref(values));
  }

  const dateProps = (field: SearchError["field"]) => ({
    "aria-invalid": error?.field === field || undefined,
    "aria-describedby": error?.field === field ? errorId : undefined,
    // Set the minimum lazily (no render-time clock): pick-up and return can't be in the past.
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      event.currentTarget.min = todayIso();
    },
  });

  return (
    <form
      action={SEARCH_ACTION}
      method="get"
      role="search"
      aria-label="Search rentals"
      noValidate
      onSubmit={onSubmit}
      className="rounded-3xl bg-surface p-3 shadow-[var(--shadow-float)] ring-1 ring-line/60 sm:p-5"
    >
      {categoryField}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-[1.5fr_1.2fr_1fr_1fr_auto] lg:items-end">
        <div className="col-span-2 grid gap-1 lg:col-span-1">
          <Label htmlFor="search-q" className={labelClass}>
            What do you need?
          </Label>
          <div className="relative">
            <Search aria-hidden="true" className={iconClass} />
            <Input
              id="search-q"
              name="q"
              type="search"
              placeholder="Car, condo, camera…"
              maxLength={SEARCH_LIMITS.q}
              autoComplete="off"
              className={`${fieldClass} pl-10`}
            />
          </div>
        </div>

        <div className="col-span-2 grid min-w-0 gap-1 lg:col-span-1">
          <Label htmlFor="search-city" className={labelClass}>
            Location
          </Label>
          <div className="relative">
            <MapPin aria-hidden="true" className={iconClass} />
            <Input
              id="search-city"
              name="city"
              placeholder="City, e.g. Cebu City"
              maxLength={SEARCH_LIMITS.city}
              autoComplete="address-level2"
              list={cityListId}
              className={`${fieldClass} pl-10`}
            />
          </div>
          {cityOptions}
        </div>

        <div className="grid min-w-0 gap-1">
          <Label htmlFor="search-start" className={labelClass}>
            Pick-up
          </Label>
          <Input id="search-start" name="start" type="date" className={fieldClass} {...dateProps("start")} />
        </div>
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="search-end" className={labelClass}>
            Return
          </Label>
          <Input id="search-end" name="end" type="date" className={fieldClass} {...dateProps("end")} />
        </div>

        <Button
          type="submit"
          size="lg"
          className="group col-span-2 h-11 rounded-xl px-6 text-sm font-semibold transition-transform active:scale-[0.98] lg:col-span-1"
        >
          <Search aria-hidden="true" className="transition-transform group-hover:scale-110" />
          Search
        </Button>
      </div>
      <p id={errorId} aria-live="polite" className="mt-3 text-sm font-medium text-danger empty:hidden">
        {error?.message}
      </p>
    </form>
  );
}
