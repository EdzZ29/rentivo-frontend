import type { Category } from "@/lib/api/types";
import { filterableAttributes } from "./search";

/**
 * How each kind of rental is booked. A car is picked up and returned at set times, a home is
 * checked into for nights, an event kit is booked for a day and a time window, a shop space is
 * leased by the month, and gear is simply rented from one day to another. The booking bar at the
 * top of /rentals changes its fields to match the chosen category.
 *
 * Extras only appear when the category really has that filterable attribute in the catalog, so a
 * renamed or removed attribute never leaves a dead control.
 */

export type DurationUnit = "day" | "night" | "hour" | "month";

export interface BookingExtra {
  /** Catalog attribute key. */
  key: string;
  /** "check" → `attr[key]=true`; "atLeast" → `attrMin[key]=N` (N or more). */
  kind: "check" | "atLeast";
  label: string;
  /** Choices for "atLeast" (e.g. 1, 2, 3, 4 bedrooms). */
  choices?: number[];
  /** Suffix in the choice label, e.g. "guests". */
  noun?: string;
}

export interface BookingMode {
  id: "vehicle" | "boat" | "stay" | "lease" | "event" | "gear";
  /** Word used in the heading, e.g. "Car Rentals". */
  heading: string;
  locationLabel: string;
  locationPlaceholder: string;
  startLabel: string;
  endLabel: string;
  /** Pick-up and return times as well as dates. */
  withTime: boolean;
  defaultStartTime: string;
  defaultEndTime: string;
  /** Length used to fill the end date when only the start is chosen. */
  defaultSpanDays: number;
  unit: DurationUnit;
  /** Keyword field next to the location (gear and "all categories"). */
  withKeyword: boolean;
  extras: BookingExtra[];
}

const BASE = {
  withTime: false,
  defaultStartTime: "10:00",
  defaultEndTime: "10:00",
  defaultSpanDays: 1,
  withKeyword: false,
  extras: [] as BookingExtra[],
};

const MODES: Record<BookingMode["id"], BookingMode> = {
  vehicle: {
    ...BASE,
    id: "vehicle",
    heading: "Vehicle Rentals",
    locationLabel: "Pick-up location",
    locationPlaceholder: "City or airport, e.g. Cebu City",
    startLabel: "Pick-up",
    endLabel: "Return",
    withTime: true,
    defaultSpanDays: 3,
    unit: "day",
    extras: [
      { key: "withDriver", kind: "check", label: "With a driver" },
      { key: "seats", kind: "atLeast", label: "Seats", choices: [2, 4, 5, 7, 12], noun: "seats" },
    ],
  },
  boat: {
    ...BASE,
    id: "boat",
    heading: "Boat Rentals",
    locationLabel: "Departure point",
    locationPlaceholder: "Port or beach, e.g. El Nido",
    startLabel: "Departure",
    endLabel: "Return",
    withTime: true,
    defaultStartTime: "08:00",
    defaultEndTime: "17:00",
    defaultSpanDays: 0,
    unit: "hour",
    extras: [
      { key: "withOperator", kind: "check", label: "With an operator" },
      { key: "capacity", kind: "atLeast", label: "Passengers", choices: [2, 4, 6, 10, 20], noun: "people" },
    ],
  },
  stay: {
    ...BASE,
    id: "stay",
    heading: "Stays",
    locationLabel: "Destination",
    locationPlaceholder: "City or area, e.g. Makati",
    startLabel: "Check-in",
    endLabel: "Check-out",
    unit: "night",
    extras: [
      { key: "bedrooms", kind: "atLeast", label: "Bedrooms", choices: [1, 2, 3, 4], noun: "bedrooms" },
      { key: "aircon", kind: "check", label: "Air-conditioned" },
      { key: "wifi", kind: "check", label: "Wi-Fi" },
    ],
  },
  lease: {
    ...BASE,
    id: "lease",
    heading: "Commercial Spaces",
    locationLabel: "Location",
    locationPlaceholder: "City or business district",
    startLabel: "Move-in",
    endLabel: "Lease ends",
    defaultSpanDays: 30,
    unit: "month",
    extras: [{ key: "floorArea", kind: "atLeast", label: "Floor area", choices: [20, 50, 100, 250, 500], noun: "m²" }],
  },
  event: {
    ...BASE,
    id: "event",
    heading: "Event Rentals",
    locationLabel: "Event venue",
    locationPlaceholder: "City of the event",
    startLabel: "Event starts",
    endLabel: "Ends",
    withTime: true,
    defaultStartTime: "09:00",
    defaultEndTime: "21:00",
    defaultSpanDays: 0,
    unit: "hour",
    extras: [
      { key: "deliveryIncluded", kind: "check", label: "Delivery and set-up included" },
      { key: "capacity", kind: "atLeast", label: "Guests", choices: [20, 50, 100, 200, 500], noun: "guests" },
    ],
  },
  gear: {
    ...BASE,
    id: "gear",
    heading: "Rentals",
    locationLabel: "Location",
    locationPlaceholder: "City, e.g. Cebu City",
    startLabel: "Rent from",
    endLabel: "Return by",
    defaultSpanDays: 3,
    unit: "day",
    withKeyword: true,
  },
};

const MODE_BY_CATEGORY: Record<string, BookingMode["id"]> = {
  "cars-and-vehicles": "vehicle",
  "motorcycles-and-scooters": "vehicle",
  "boats-and-watercraft": "boat",
  "houses-and-apartments": "stay",
  "rooms-and-boarding-houses": "stay",
  "commercial-properties": "lease",
  "event-equipment": "event",
  "party-supplies": "event",
};

/** The booking mode for a category, with only the extras that category actually supports. */
export function bookingModeFor(categories: Category[], categorySlug?: string, subcategorySlug?: string): BookingMode {
  const mode = MODES[(categorySlug && MODE_BY_CATEGORY[categorySlug]) || "gear"];
  const available = new Map(filterableAttributes(categories, categorySlug, subcategorySlug).map((a) => [a.key, a]));
  const extras = mode.extras.filter((extra) => {
    const attribute = available.get(extra.key);
    return attribute && (extra.kind === "check" ? attribute.type === "BOOLEAN" : attribute.type === "NUMBER");
  });
  const category = categories.find((item) => item.slug === categorySlug);
  const heading = category && mode.id === "gear" ? `${category.name} Rentals` : mode.heading;
  return { ...mode, heading, extras };
}

/** `YYYY-MM-DD` / `HH:MM` parts of a search date (`2026-12-03` or `2026-12-03T10:00`). */
export function splitDateTime(value?: string): { date: string; time: string } {
  if (!value) return { date: "", time: "" };
  const [date, time = ""] = value.split("T");
  return { date, time };
}

function toDate(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0);
}

/** `YYYY-MM-DD` plus `days`, in local time. */
export function addDays(date: string, days: number): string {
  const next = toDate(date);
  next.setDate(next.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

/** "Thu, Dec 3". */
export function formatDay(date: string): string {
  return toDate(date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "10:00 AM". */
export function formatTime(time: string): string {
  return toDate("2000-01-01", time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** Every half hour of the day as `HH:MM`. */
export const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(index / 2))}:${index % 2 ? "30" : "00"}`;
});

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The length of a booking in the mode's own terms: "3 days", "2 nights", "6 hours", "3 months". */
export function durationLabel(mode: BookingMode, start: string, end: string, startTime = "", endTime = ""): string | null {
  if (!start || !end) return null;
  const from = toDate(start, mode.withTime ? startTime : undefined);
  const to = toDate(end, mode.withTime ? endTime : undefined);
  const minutes = (to.getTime() - from.getTime()) / 60_000;
  if (minutes <= 0) return null;
  const days = Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86_400_000);
  switch (mode.unit) {
    case "night":
      return days > 0 ? plural(days, "night") : null;
    case "hour":
      return minutes < 24 * 60 ? plural(Math.ceil(minutes / 60), "hour") : plural(Math.ceil(minutes / 1440), "day");
    case "month":
      return days >= 28 ? plural(Math.round(days / 30), "month") : plural(Math.max(1, days), "day");
    default:
      return plural(Math.max(1, Math.ceil(minutes / 1440)), "day");
  }
}
