import type { Category, CategoryAttribute, FeeChargeType, OwnerListing, OwnerListingInput } from "@/lib/api/types";

/**
 * The listing form's state (everything as the owner typed it) and its conversion to the API's
 * `OwnerListingInput`. Pure, so it is shared by the client form and unit tests.
 */

export const PRICE_UNITS = ["hour", "day", "week", "month"] as const;
export type PriceUnitKey = (typeof PRICE_UNITS)[number];
export type DurationUnit = "hours" | "days";

export const MAX_FEES = 10;
export const MAX_POLICIES = 15;

export interface FeeDraft {
  name: string;
  amount: string;
  chargeType: FeeChargeType;
}

export interface DurationDraft {
  value: string;
  unit: DurationUnit;
}

/** Raw attribute values: text/select/number as strings, multi-select as lists, yes/no as booleans. */
export type AttributeDraft = string | string[] | boolean;

export interface ListingDraft {
  categorySlug: string;
  subcategorySlug: string;
  title: string;
  description: string;
  attributes: Record<string, AttributeDraft>;
  unitsAvailable: string;
  city: string;
  area: string;
  latitude: string;
  longitude: string;
  prices: Record<PriceUnitKey, string>;
  deposit: string;
  fees: FeeDraft[];
  minDuration: DurationDraft;
  maxDuration: DurationDraft;
  policies: string[];
}

export const emptyDraft = (): ListingDraft => ({
  categorySlug: "",
  subcategorySlug: "",
  title: "",
  description: "",
  attributes: {},
  unitsAvailable: "1",
  city: "",
  area: "",
  latitude: "",
  longitude: "",
  prices: { hour: "", day: "", week: "", month: "" },
  deposit: "",
  fees: [],
  minDuration: { value: "", unit: "days" },
  maxDuration: { value: "", unit: "days" },
  policies: [],
});

/** Attribute fields for a category plus its chosen subcategory (subcategories add their own). */
export function attributeDefinitions(categories: Category[], categorySlug: string, subcategorySlug: string): CategoryAttribute[] {
  const category = categories.find((item) => item.slug === categorySlug);
  if (!category) return [];
  const subcategory = category.subcategories.find((item) => item.slug === subcategorySlug);
  return [...category.attributes, ...(subcategory?.attributes ?? [])];
}

const AMOUNT = /^\d{1,9}(\.\d{1,2})?$/;
/** "₱1,500.50 " → "1500.50"; "" stays "". */
export const cleanAmount = (value: string) => value.replace(/[₱,\s]/g, "");

const toHours = ({ value, unit }: DurationDraft): number | null => {
  if (value.trim() === "") return null;
  const number = Number(value);
  return unit === "days" ? number * 24 : number;
};

const fromHours = (hours: number | null | undefined): DurationDraft =>
  hours == null
    ? { value: "", unit: "days" }
    : hours % 24 === 0
      ? { value: String(hours / 24), unit: "days" }
      : { value: String(hours), unit: "hours" };

export type DraftErrors = Record<string, string>;

/**
 * Checks the draft and builds the API body. Field keys in `errors` match the API's field paths
 * (`title`, `prices.day`, `fees.0.amount`, `attributes.seats`, …) so server errors land in the
 * same places.
 */
export function toListingInput(
  draft: ListingDraft,
  definitions: CategoryAttribute[],
  submitForReview: boolean,
): { input: OwnerListingInput | null; errors: DraftErrors } {
  const errors: DraftErrors = {};
  const title = draft.title.trim();
  const description = draft.description.trim();

  if (!draft.categorySlug) errors.categorySlug = "Choose a category.";
  if (title.length < 5) errors.title = "Enter a title of at least 5 characters.";
  if (title.length > 120) errors.title = "Keep the title to 120 characters.";
  if (description.length < 20) errors.description = "Describe your rental in at least 20 characters.";
  if (description.length > 4000) errors.description = "Keep the description to 4,000 characters.";

  const units = Number(draft.unitsAvailable);
  if (!Number.isInteger(units) || units < 1 || units > 999) errors.unitsAvailable = "Enter a whole number from 1 to 999.";
  if (draft.city.trim().length < 2) errors.city = "Enter the city.";
  if (draft.area.trim().length < 2) errors.area = "Enter the barangay, district or landmark.";

  const latitude = Number(draft.latitude);
  const longitude = Number(draft.longitude);
  if (draft.latitude.trim() === "" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    errors.latitude = "Enter a latitude between -90 and 90, or use your current location.";
  }
  if (draft.longitude.trim() === "" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    errors.longitude = "Enter a longitude between -180 and 180.";
  }

  const prices: OwnerListingInput["prices"] = {};
  for (const unit of PRICE_UNITS) {
    const value = cleanAmount(draft.prices[unit]);
    if (value === "") continue;
    if (!AMOUNT.test(value)) errors[`prices.${unit}`] = "Enter an amount such as 1500 or 1499.50.";
    else if (Number(value) === 0) errors[`prices.${unit}`] = "A price must be more than zero. Leave it empty instead.";
    else prices[unit] = value;
  }
  if (PRICE_UNITS.every((unit) => cleanAmount(draft.prices[unit]) === "")) {
    errors.prices = "Set at least one price: per hour, day, week or month.";
  }

  const deposit = cleanAmount(draft.deposit);
  if (deposit !== "" && !AMOUNT.test(deposit)) errors.deposit = "Enter an amount such as 3000, or leave it empty.";

  const fees = draft.fees.map((fee, index) => {
    const name = fee.name.trim();
    const amount = cleanAmount(fee.amount);
    if (name.length < 2 || name.length > 60) errors[`fees.${index}.name`] = "Name the fee (2 to 60 characters).";
    if (!AMOUNT.test(amount)) errors[`fees.${index}.amount`] = "Enter an amount such as 500.";
    return { name, amount, chargeType: fee.chargeType };
  });
  if (fees.length > MAX_FEES) errors.fees = `Add at most ${MAX_FEES} fees.`;

  const minDurationHours = toHours(draft.minDuration);
  const maxDurationHours = toHours(draft.maxDuration);
  for (const [key, hours] of [
    ["minDurationHours", minDurationHours],
    ["maxDurationHours", maxDurationHours],
  ] as const) {
    if (hours !== null && (!Number.isInteger(hours) || hours < 1 || hours > 8760)) {
      errors[key] = "Enter a whole number, up to one year.";
    }
  }
  if (minDurationHours !== null && maxDurationHours !== null && !errors.minDurationHours && maxDurationHours < minDurationHours) {
    errors.maxDurationHours = "The longest rental can’t be shorter than the shortest.";
  }

  const policies = draft.policies.map((text) => text.trim()).filter(Boolean);
  policies.forEach((text, index) => {
    if (text.length < 3 || text.length > 300) errors[`policies.${index}`] = "Write each rule in 3 to 300 characters.";
  });
  if (policies.length > MAX_POLICIES) errors.policies = `Add at most ${MAX_POLICIES} rules.`;

  const attributes: OwnerListingInput["attributes"] = {};
  for (const definition of definitions) {
    const raw = draft.attributes[definition.key];
    if (raw === undefined) continue;
    switch (definition.type) {
      case "BOOLEAN":
        attributes[definition.key] = raw === true;
        break;
      case "NUMBER": {
        if (typeof raw !== "string" || raw.trim() === "") break;
        const number = Number(raw);
        if (!Number.isFinite(number) || number < 0) errors[`attributes.${definition.key}`] = "Enter a number of 0 or more.";
        else attributes[definition.key] = number;
        break;
      }
      case "MULTI_SELECT":
        if (Array.isArray(raw) && raw.length > 0) attributes[definition.key] = raw;
        break;
      default:
        if (typeof raw === "string" && raw.trim() !== "") attributes[definition.key] = raw.trim();
    }
  }

  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    errors,
    input: {
      categorySlug: draft.categorySlug,
      subcategorySlug: draft.subcategorySlug || null,
      title,
      description,
      attributes,
      prices,
      deposit: deposit === "" ? null : deposit,
      fees,
      minDurationHours,
      maxDurationHours,
      unitsAvailable: units,
      city: draft.city.trim(),
      area: draft.area.trim(),
      latitude,
      longitude,
      policies,
      submitForReview,
    },
  };
}

/** "1500.00" → "1500"; "1499.50" stays. */
const plainAmount = (amount: string) => amount.replace(/\.00$/, "");

/** The form state for editing a saved listing. */
export function draftFromListing(listing: OwnerListing): ListingDraft {
  const attributes: Record<string, AttributeDraft> = {};
  for (const [key, value] of Object.entries(listing.attributes)) {
    if (typeof value === "boolean" || Array.isArray(value)) attributes[key] = value as AttributeDraft;
    else if (value !== null && value !== undefined) attributes[key] = String(value);
  }
  return {
    categorySlug: listing.category.slug,
    subcategorySlug: listing.subcategory?.slug ?? "",
    title: listing.title,
    description: listing.description,
    attributes,
    unitsAvailable: String(listing.unitsAvailable),
    city: listing.city,
    area: listing.area,
    latitude: String(listing.latitude),
    longitude: String(listing.longitude),
    prices: {
      hour: listing.prices.hour ? plainAmount(listing.prices.hour.amount) : "",
      day: listing.prices.day ? plainAmount(listing.prices.day.amount) : "",
      week: listing.prices.week ? plainAmount(listing.prices.week.amount) : "",
      month: listing.prices.month ? plainAmount(listing.prices.month.amount) : "",
    },
    deposit: listing.deposit ? plainAmount(listing.deposit.amount) : "",
    fees: listing.fees.map((fee) => ({ name: fee.name, amount: plainAmount(fee.amount.amount), chargeType: fee.chargeType })),
    minDuration: fromHours(listing.minDurationHours),
    maxDuration: fromHours(listing.maxDurationHours),
    policies: listing.policies,
  };
}

/** "10.3330, 123.8970" (as copied from Google Maps) → both coordinates, else null. */
export function parseCoordinatePair(text: string): { latitude: string; longitude: string } | null {
  const match = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
  return match ? { latitude: match[1], longitude: match[2] } : null;
}

/** Suggested rental rules the owner can add with one click. */
export const SUGGESTED_RULES = [
  "Valid government ID required at pick-up.",
  "Free cancellation up to 24 hours before the rental starts.",
  "Return it clean and in the same condition.",
  "Late returns are charged per extra hour.",
  "Damage beyond normal wear is deducted from the deposit.",
  "No smoking.",
  "No pets.",
];
