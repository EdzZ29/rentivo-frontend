import type { Page } from "@playwright/test";
import type { Category, ListingCard, PopularLocation, ProviderProfile } from "../../src/lib/api/types";
import { API_URL } from "../../playwright.config";

/** Reads the real backend (constitution I: e2e compares against the API, no mocks). */
export async function api<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`API ${path} → ${response.status}`);
  return (await response.json()) as T;
}

export const apiData = {
  popularCategories: async () => (await api<{ data: Category[] }>("/categories?sort=popular&limit=8")).data,
  featured: async () => (await api<{ data: ListingCard[] }>("/listings/featured?limit=8")).data,
  recommended: async () => (await api<{ data: ListingCard[] }>("/listings/recommended?limit=8")).data,
  recent: async () => (await api<{ data: ListingCard[] }>("/listings/recent?limit=8")).data,
  locations: async () => (await api<{ data: PopularLocation[] }>("/locations?limit=6")).data,
  providers: async () => (await api<{ data: ProviderProfile[] }>("/providers?verifiedOnly=true&limit=8")).data,
};

/** Display formatting duplicated on purpose, so tests catch a broken formatter. */
export function money(amount: string) {
  const [whole, cents] = amount.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return cents && cents !== "00" ? `₱${grouped}.${cents}` : `₱${grouped}`;
}

export const UNIT = { HOUR: "hour", DAY: "day", WEEK: "week", MONTH: "month" } as const;

/** Waits until every streamed data section has replaced its skeleton. */
export async function waitForSections(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll('[aria-busy="true"]').length === 0, null, {
    timeout: 15_000,
  });
}

/** Scrolls through the whole page (revealing every section) and back to the top. */
export async function revealAll(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
      // The page scrolls smoothly; jump instantly so each section really enters the viewport.
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(900); // reveal transition is 0.7 s
}
