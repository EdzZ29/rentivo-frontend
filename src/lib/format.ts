import type { Money, PriceUnit, UnitPrice } from "@/lib/api/types";

/** Display formatting (research R7). Money stays a decimal string — never float arithmetic. */

const LOCALE = "en-PH";

/** "1800.00" → "₱1,800"; "1250.50" → "₱1,250.50". Display only. */
export function formatMoney({ amount, currency }: Money): string {
  const hasCentavos = !/\.0*$/.test(amount) && amount.includes(".");
  const formatter = new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: hasCentavos ? 2 : 0,
    maximumFractionDigits: 2,
  });
  // Intl formats decimal strings exactly (no conversion through Number).
  return formatter.format(amount as `${number}`);
}

const UNIT_LABELS: Record<PriceUnit, string> = {
  HOUR: "hour",
  DAY: "day",
  WEEK: "week",
  MONTH: "month",
};

export function unitLabel(unit: PriceUnit): string {
  return UNIT_LABELS[unit];
}

/** "₱1,800 / day" */
export function formatPrice({ unit, price }: UnitPrice): string {
  return `${formatMoney(price)} / ${unitLabel(unit)}`;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatRating(value: number): string {
  return value.toFixed(1);
}

/** First letters of the first two words ("Cebu Wheels Rental" → "CW"). */
export function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
  return letters || "?";
}

/** 850 → "850 m"; 1234 → "1.2 km"; 25000 → "25 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}
