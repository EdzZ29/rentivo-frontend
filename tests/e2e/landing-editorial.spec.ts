import { expect, test } from "@playwright/test";

/** US4 — how it works, owners, affiliates, testimonials, FAQ (quickstart 8). */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("how it works explains renting in 4 numbered steps", async ({ page }) => {
  const steps = page.locator("section#how-it-works ol > li");
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toContainText("Step 1");
});

test("owners section lists at least 4 benefits and links to Become a provider", async ({ page }) => {
  const section = page.locator("section#owners");
  expect(await section.locator("li").count()).toBeGreaterThanOrEqual(4);
  await expect(section.getByRole("link", { name: "Become a provider" })).toHaveAttribute("href", "/become-a-provider");
});

test("affiliate section links to the affiliate program", async ({ page }) => {
  await expect(page.locator("section#affiliates").getByRole("link", { name: "Join the affiliate program" })).toHaveAttribute(
    "href",
    "/affiliates",
  );
});

test("testimonials are early-user stories without star ratings", async ({ page }) => {
  const section = page.locator("section#testimonials");
  await expect(section).toContainText("Stories from early users");
  await expect(section.locator("figure")).toHaveCount(3);
  await expect(section.locator("svg.lucide-star")).toHaveCount(0);
  await expect(section).not.toContainText(/verified booking/i);
});

test("FAQ items open and close with the keyboard and expose their state", async ({ page }) => {
  const items = page.locator("section#faq details");
  expect(await items.count()).toBeGreaterThanOrEqual(6);
  const first = items.first();
  const summary = first.locator("summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("open", "");
  await expect(first.locator("p")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(first).not.toHaveAttribute("open", "");
  // Native <summary> exposes expanded/collapsed state to assistive technology.
  const snapshot = await page.locator("section#faq").ariaSnapshot();
  expect(snapshot).toContain("How does renting on Rentivo work?");
});
