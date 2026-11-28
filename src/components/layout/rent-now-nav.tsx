import Link from "next/link";
import type { Category } from "@/lib/api/types";
import { getCategories } from "@/services/catalog";
import { RentNowMenu, type MenuColumn } from "./rent-now-menu";

/** Menu columns and the categories each one gathers; a category not listed here goes in the last one. */
const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Vehicles", slugs: ["cars-and-vehicles", "motorcycles-and-scooters", "boats-and-watercraft"] },
  { title: "Homes & spaces", slugs: ["houses-and-apartments", "rooms-and-boarding-houses", "commercial-properties"] },
  {
    title: "Gadgets & gear",
    slugs: ["gadgets-and-electronics", "computers-and-laptops", "cameras-and-photography", "musical-instruments", "sports-and-outdoors"],
  },
  {
    title: "Equipment & events",
    slugs: ["tools-and-construction", "event-equipment", "party-supplies", "furniture-and-appliances", "other-rentals"],
  },
];

export function buildMenuColumns(categories: Category[]): MenuColumn[] {
  const toLink = (category: Category) => ({
    label: category.name,
    href: `/rentals?${new URLSearchParams({ category: category.slug })}`,
    iconKey: category.iconKey,
  });
  const placed = new Set(GROUPS.flatMap((group) => group.slugs));
  const columns = GROUPS.map((group) => ({
    title: group.title,
    links: group.slugs
      .map((slug) => categories.find((category) => category.slug === slug))
      .filter((category): category is Category => Boolean(category))
      .map(toLink),
  }));
  columns[columns.length - 1].links.push(...categories.filter((category) => !placed.has(category.slug)).map(toLink));
  return columns.filter((column) => column.links.length > 0);
}

export const RENT_NOW_LINK = "inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium text-[color:var(--hdr-fg)] transition-[background-color] hover:bg-[color:var(--hdr-hover)]";

/** Plain "Rent now" link: while the menu loads, or when categories can't be loaded. */
export function RentNowLink() {
  return (
    <Link href="/rentals" className={RENT_NOW_LINK}>
      Rent now
    </Link>
  );
}

/** "Rent now" header item with the category mega menu (live categories, cached). */
export async function RentNowNav() {
  let categories: Category[];
  try {
    categories = await getCategories();
  } catch {
    return <RentNowLink />;
  }
  const columns = buildMenuColumns(categories);
  return columns.length > 0 ? <RentNowMenu columns={columns} /> : <RentNowLink />;
}
