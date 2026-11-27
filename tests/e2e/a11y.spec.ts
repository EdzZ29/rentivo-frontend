import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { revealAll, waitForSections } from "./support";

/** SC-005 / FR-025 — 0 serious or critical axe violations (WCAG 2.0–2.2 A/AA incl. target size). */

test("landing page has no serious or critical accessibility violations", async ({ page }) => {
  await page.goto("/");
  await waitForSections(page);
  // Check every section in its settled state (scroll reveal finished).
  await revealAll(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const blocking = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
  expect(
    blocking.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`),
  ).toEqual([]);
});

test("landmarks and heading order", async ({ page }) => {
  await page.goto("/");
  await waitForSections(page);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const levels = await page
    .locator("main h1, main h2, main h3, main h4")
    .evaluateAll((headings) => headings.map((heading) => Number(heading.tagName[1])));
  for (let index = 1; index < levels.length; index++) {
    expect(levels[index] - levels[index - 1], `heading ${index} skips a level`).toBeLessThanOrEqual(1);
  }
});

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await page.waitForURL(/#main$/);
});

test("sections revealed on scroll end fully visible", async ({ page }) => {
  await page.goto("/");
  await waitForSections(page);
  await revealAll(page);
  const faded = await page
    .locator("main .reveal")
    .evaluateAll((elements) => elements.filter((element) => getComputedStyle(element).opacity !== "1").length);
  expect(faded).toBe(0);
});
