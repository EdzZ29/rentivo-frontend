"use client";

import { createContext, useContext, useEffect, useRef, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { DEFAULT_RADIUS_KM } from "./search";

interface BrowseState {
  pending: boolean;
  navigate: (href: string) => void;
}

const BrowseContext = createContext<BrowseState>({ pending: false, navigate: () => {} });
export const useBrowse = () => useContext(BrowseContext);

/** Fields whose values are only meaningful for one category. */
const isCategoryScoped = (name: string) => name === "subcategory" || /^attr(Min|Max)?\[/.test(name);

/**
 * Builds the canonical `/rentals?…` address from the filter form: empty values and defaults are
 * left out, `attrMin`/`attrMax` become `attr[key]=min..max`, repeated values become `a,b`, and
 * any change returns to page 1. A category change drops the old category's filters (FR-013).
 */
export function formToHref(form: HTMLFormElement, changed?: string): string {
  const data = new FormData(form);
  const values = new Map<string, string[]>();
  const ranges = new Map<string, { min?: string; max?: string }>();

  for (const [name, raw] of data.entries()) {
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (!value || name === "page") continue;
    if (changed === "category" && isCategoryScoped(name)) continue;
    if (name === "unit" && value === "any") continue;
    if (name === "radiusKm" && value === String(DEFAULT_RADIUS_KM)) continue;
    const range = /^attr(Min|Max)\[(.+)\]$/.exec(name);
    if (range) {
      const entry = ranges.get(range[2]) ?? {};
      entry[range[1] === "Min" ? "min" : "max"] = value;
      ranges.set(range[2], entry);
      continue;
    }
    values.set(name, [...(values.get(name) ?? []), value]);
  }

  const params = new URLSearchParams();
  for (const [name, list] of values) params.set(name, list.join(","));
  for (const [key, { min = "", max = "" }] of ranges) params.set(`attr[${key}]`, `${min}..${max}`);
  // Without coordinates, distance sort and radius don't apply.
  if (!params.has("lat")) {
    params.delete("radiusKm");
    if (params.get("sort") === "distance") params.delete("sort");
  }
  // Booking times join their dates: start=2026-12-03 + startTime=10:00 → start=2026-12-03T10:00.
  for (const field of ["start", "end"]) {
    const time = params.get(`${field}Time`);
    params.delete(`${field}Time`);
    const date = params.get(field);
    if (date && time && !date.includes("T")) params.set(field, `${date}T${time}`);
  }
  if (!params.has("q") && params.get("sort") === "relevance") params.delete("sort");
  // The default order is implied: relevance with a keyword, distance with a location, else newest.
  const defaultSort = params.has("q") ? "relevance" : params.has("lat") ? "distance" : "-publishedAt";
  if (params.get("sort") === defaultSort) params.delete("sort");
  const query = params.toString();
  return query ? `/rentals?${query}` : "/rentals";
}

/**
 * The browse page's single GET form (works as normal page loads without JavaScript, FR-025).
 * With JavaScript, any committed change (checkbox, radio, select, or a text field on blur/Enter)
 * updates the address in place; the results dim until the new ones arrive (FR-019).
 */
export function BrowseForm({ children, className }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = (href: string) => startTransition(() => router.push(href, { scroll: false }));
  const formRef = useRef<HTMLFormElement>(null);
  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  });

  // Native "change" (not React's per-keystroke onChange): checkboxes, radios and selects commit at
  // once; text and number fields commit on blur or Enter.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const onChange = (event: Event) => {
      const target = event.target as HTMLInputElement | HTMLSelectElement;
      // Unnamed controls (the mobile "Filters" toggle) are not part of the search.
      if (!target.name) return;
      // Booking bar fields wait for its Search button.
      if (target.dataset.commit === "submit") return;
      navigateRef.current(formToHref(form, target.name));
    };
    form.addEventListener("change", onChange);
    return () => form.removeEventListener("change", onChange);
  }, []);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(formToHref(event.currentTarget));
    // Close the mobile filter panel after "Show results".
    const toggle = document.getElementById("filters-toggle") as HTMLInputElement | null;
    if (toggle) toggle.checked = false;
  };

  return (
    <BrowseContext.Provider value={{ pending, navigate }}>
      <form id="browse" action="/rentals" method="get" role="search" aria-label="Browse rentals" ref={formRef} onSubmit={onSubmit} className={className}>
        {children}
      </form>
    </BrowseContext.Provider>
  );
}

/** Results area: dimmed and marked busy while a new search loads (FR-019). */
export function ResultsRegion({ children }: { children: ReactNode }) {
  const { pending } = useBrowse();
  return (
    <div aria-busy={pending || undefined} className={cn("transition-opacity duration-200", pending && "pointer-events-none opacity-50")}>
      {children}
    </div>
  );
}
