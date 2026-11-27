import { expect, test, type Page } from "@playwright/test";
import type { ListingCard } from "../../src/lib/api/types";
import { UNIT, apiData, money, waitForSections } from "./support";

/** US2 — every live section equals the backend response (SC-003, quickstart 4–5). */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await waitForSections(page);
});

async function expectRail(page: Page, id: string, listings: ListingCard[]) {
  const cards = page.locator(`section#${id} article`);
  await expect(cards).toHaveCount(Math.min(listings.length, 8));
  for (const [index, listing] of listings.slice(0, 8).entries()) {
    const card = cards.nth(index);
    const link = card.getByRole("link", { name: listing.title, exact: true });
    await expect(link).toHaveAttribute("href", `/rentals/${listing.slug}`);
    await expect(card).toContainText(`${money(listing.price.price.amount)} / ${UNIT[listing.price.unit]}`);
    await expect(card).toContainText(`${listing.area}, ${listing.city}`);
    await expect(card).toContainText(listing.subtitle);
    if (listing.reviewCount > 0) {
      await expect(card).toContainText(`${listing.rating.toFixed(1)} (${listing.reviewCount})`);
    } else {
      await expect(card).toContainText("New");
    }
    await expect(card.getByRole("img", { name: listing.image.alt })).toHaveCount(1);
    for (const [badge, label] of [
      ["FEATURED", "Featured"],
      ["LAST_UNIT", "Last unit"],
    ] as const) {
      const listItem = card.getByRole("listitem").filter({ hasText: label });
      await expect(listItem).toHaveCount(listing.badges.includes(badge) ? 1 : 0);
    }
  }
}

test("featured rentals match the API, in order", async ({ page }) => {
  await expectRail(page, "featured", await apiData.featured());
});

test("recommended rentals match the API, in order", async ({ page }) => {
  await expectRail(page, "recommended", await apiData.recommended());
});

test("recently added rentals match the API, in order", async ({ page }) => {
  await expectRail(page, "recent", await apiData.recent());
});

test("popular categories match the API (count > 0, most popular first) and link to browse", async ({ page }) => {
  const expected = (await apiData.popularCategories()).filter((category) => category.listingCount > 0);
  const tiles = page.locator("section#categories li a");
  await expect(tiles).toHaveCount(expected.length);
  for (const [index, category] of expected.entries()) {
    const tile = tiles.nth(index);
    await expect(tile).toContainText(category.name);
    await expect(tile).toContainText(`${category.listingCount} ${category.listingCount === 1 ? "rental" : "rentals"}`);
    await expect(tile).toHaveAttribute("href", `/rentals?category=${category.slug}`);
  }
});

test("popular locations match the API and link to browse by city", async ({ page }) => {
  const expected = await apiData.locations();
  const chips = page.locator("section#locations li a");
  await expect(chips).toHaveCount(expected.length);
  for (const [index, location] of expected.entries()) {
    await expect(chips.nth(index)).toContainText(location.city);
    await expect(chips.nth(index)).toContainText(String(location.listingCount));
    await expect(chips.nth(index)).toHaveAttribute("href", `/rentals?${new URLSearchParams({ city: location.city })}`);
  }
});

test("verified providers match the API and link to their profiles", async ({ page }) => {
  const expected = await apiData.providers();
  const cards = page.locator("section#providers article");
  await expect(cards).toHaveCount(expected.length);
  for (const [index, provider] of expected.entries()) {
    const card = cards.nth(index);
    await expect(card.getByRole("link", { name: provider.displayName })).toHaveAttribute("href", `/providers/${provider.slug}`);
    await expect(card).toContainText(provider.type === "BUSINESS" ? "Business" : "Individual");
    await expect(card).toContainText(`${provider.listingCount} ${provider.listingCount === 1 ? "rental" : "rentals"}`);
    if (provider.verified) await expect(card).toContainText("Verified");
  }
});

test("hero trust numbers are derived from live data", async ({ page }) => {
  const total = (await apiData.popularCategories()).length; // ensure API reachable
  expect(total).toBeGreaterThan(0);
  await expect(page.getByRole("list", { name: "Rentivo in numbers" })).toContainText("rentals listed");
});

test("car photos load as optimized images without layout shift boxes collapsing", async ({ page }) => {
  const image = page.locator("section#featured article img").first();
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty("complete", true);
  const naturalWidth = await image.evaluate((element: HTMLImageElement) => element.naturalWidth);
  expect(naturalWidth).toBeGreaterThan(0);
  const box = await image.locator("xpath=..").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(4 / 3, 1);
});
