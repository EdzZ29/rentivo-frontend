import type { PromotionalChannel } from "@/lib/api/types";

/**
 * Each kind of account signs in through its own door: renters at /login and /signup, owners at
 * /owner/login and /owner/signup, administrators at /admin. Joining the affiliate program is a
 * separate application on the Affiliate program page (/affiliates).
 */
export type Audience = "renter" | "owner";

export const AUTH_ROUTES = {
  /** `home`: where the account lands after signing up or logging in (unless `?next=` says otherwise). */
  renter: { login: "/login", signup: "/signup", home: "/" },
  owner: { login: "/owner/login", signup: "/owner/signup", home: "/owner/dashboard" },
  admin: { login: "/admin" },
} as const;

/** Owner dashboard pages. */
export const OWNER_ROUTES = {
  dashboard: "/owner/dashboard",
  /** Partner setup: owner profile, plan, and the commission and contract terms. */
  setup: "/owner/setup",
  listings: "/owner/listings",
  newListing: "/owner/listings/new",
  editListing: (id: string) => `/owner/listings/${id}/edit`,
} as const;

/**
 * Which door an account belongs to: administrators → admin, providers → owner, everyone else →
 * renter. (Every account also holds CUSTOMER, so that role alone says nothing.)
 */
export function audienceOf(roles: readonly string[]): Audience | "admin" {
  if (roles.includes("ADMIN")) return "admin";
  if (roles.includes("PROVIDER")) return "owner";
  return "renter";
}

export const PROMOTIONAL_CHANNELS: { value: PromotionalChannel; label: string }[] = [
  { value: "FACEBOOK", label: "Facebook" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "TIKTOK", label: "TikTok" },
  { value: "YOUTUBE", label: "YouTube" },
  { value: "WEBSITE_OR_BLOG", label: "Website or blog" },
  { value: "OTHER", label: "Other" },
];

/** A same-site path to return to after signing in (`?next=`), or null. Blocks open redirects. */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}
