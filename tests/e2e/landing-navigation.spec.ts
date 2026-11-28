import { expect, test } from "@playwright/test";
import { waitForSections } from "./support";

/** US5 — header, mobile menu, footer (quickstart 9; URL contract in contracts/ui-contract.md). */

const HEADER_LINKS = [
  ["Rent now", "/rentals"],
  ["How it works", "/#how-it-works"],
  ["Become a provider", "/become-a-provider"],
  ["Affiliate program", "/affiliates"],
  ["Log in", "/login"],
  ["Sign up", "/signup"],
] as const;

test("the header stays visible while scrolling", async ({ page }) => {
  await page.goto("/");
  await page.mouse.wheel(0, 3000);
  await page.waitForFunction(() => window.scrollY > 1000);
  const box = await page.getByRole("banner").boundingBox();
  expect(box!.y).toBe(0);
});

test("desktop header links match the URL contract", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const header = page.getByRole("banner");
  for (const [name, href] of HEADER_LINKS.filter(([name]) => name !== "Rent now")) {
    await expect(header.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
});

test("desktop Rent now opens the category menu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const trigger = page.getByRole("banner").getByRole("button", { name: "Rent now" });
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: "Browse all rentals" })).toHaveAttribute("href", "/rentals");
  await expect(page.getByRole("link", { name: "Cars and Vehicles" }).first()).toHaveAttribute("href", "/rentals?category=cars-and-vehicles");
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("mobile menu: focus moves in, is trapped, Escape closes and focus returns", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Open menu" });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await expect(dialog).toBeVisible();
  for (const [name, href] of HEADER_LINKS) {
    await expect(dialog.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  // Focus is inside the dialog and stays there while tabbing.
  for (let i = 0; i < 12; i++) {
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test("mobile menu closes when a link is chosen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "How it works" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  await page.waitForURL(/#how-it-works$/);
});

test("anchored sections are not hidden behind the sticky header", async ({ page }) => {
  await page.goto("/#faq");
  await page.waitForTimeout(800);
  const header = await page.getByRole("banner").boundingBox();
  const heading = await page.getByRole("heading", { name: "Frequently asked questions" }).boundingBox();
  expect(heading!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
});

test("footer shows live categories, link groups, legal links and the current year", async ({ page }) => {
  await page.goto("/");
  await waitForSections(page);
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Rentivo home" })).toBeVisible();
  await expect(footer).toContainText("Rent More. Own Less.");
  expect(await footer.locator('a[href^="/rentals?category="]').count()).toBeGreaterThan(0);
  for (const [name, href] of [
    ["How it works", "/#how-it-works"],
    ["Become a provider", "/become-a-provider"],
    ["Affiliate program", "/affiliates"],
    ["FAQ", "/#faq"],
    ["Help center", "/help"],
    ["Terms of service", "/terms"],
    ["Privacy policy", "/privacy"],
  ] as const) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  await expect(footer).toContainText(`© ${new Date().getFullYear()} Rentivo`);
});
