/** Site-wide constants (brand copy, public URL, navigation). No catalog data lives here. */

export interface NavLink {
  label: string;
  href: string;
}

export const siteConfig = {
  name: "Rentivo",
  tagline: "Rent More. Own Less.",
  description:
    "Discover and book rentals from trusted individuals and businesses across the Philippines: vehicles, homes, gadgets, equipment and more.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001",
} as const;

/** Header navigation (FR-006; URL contract in specs/001-landing-page/contracts/ui-contract.md). */
export const mainNav: NavLink[] = [
  { label: "Browse rentals", href: "/rentals" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Become a provider", href: "/become-a-provider" },
  { label: "Affiliate program", href: "/affiliates" },
];

export const authLinks = {
  login: { label: "Log in", href: "/login" },
  signup: { label: "Sign up", href: "/signup" },
} as const;

/**
 * Official social profiles (FR-023), shown in the footer only when set. Rentivo's real handles
 * are provided by the project owner — never placeholder links.
 */
export const socialLinks: NavLink[] = [
  { label: "Facebook", href: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK ?? "" },
  { label: "Instagram", href: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM ?? "" },
  { label: "TikTok", href: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK ?? "" },
].filter((link) => link.href.startsWith("https://"));
