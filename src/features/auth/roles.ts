import type { PromotionalChannel } from "@/lib/api/types";

/**
 * Account types on the login and sign-up pages. Joining the affiliate program is a separate
 * application on the Affiliate program page (/affiliates).
 */
export const ACCOUNT_ROLES = ["renter", "owner"] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const ROLE_COPY: Record<AccountRole, { label: string; title: string; description: string }> = {
  renter: { label: "Renter", title: "Rent items", description: "Book cars, homes, gadgets and more." },
  owner: { label: "Owner", title: "List my rentals", description: "Earn from things you already own." },
};

export function parseRole(value: unknown): AccountRole | null {
  return typeof value === "string" && (ACCOUNT_ROLES as readonly string[]).includes(value)
    ? (value as AccountRole)
    : null;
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
