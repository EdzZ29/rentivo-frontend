import { expect, test } from "@playwright/test";
import { waitForSections } from "./support";

/** SC-006 / FR-026 — no horizontal page scroll and nothing spilling out of cards at 320–1440 px. */

const WIDTHS = [320, 360, 768, 1024, 1280, 1440];

for (const width of WIDTHS) {
  test(`layout at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "widths are set explicitly; run once");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await waitForSections(page);
    // Load lazy images before measuring and capturing.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      window.scrollTo(0, 0);
    });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "horizontal page scroll").toBe(0);

    const spills = await page.locator("main article").evaluateAll((cards) =>
      cards.flatMap((card) => {
        const bounds = card.getBoundingClientRect();
        return [...card.querySelectorAll("h3, p, span")]
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1);
          })
          .map((element) => element.textContent?.slice(0, 40));
      }),
    );
    expect(spills, "text spilling out of cards").toEqual([]);

    await page.screenshot({ path: testInfo.outputPath(`landing-${width}.png`), fullPage: true });
  });
}
