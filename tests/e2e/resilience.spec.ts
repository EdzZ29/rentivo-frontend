import { spawn, type ChildProcess } from "node:child_process";
import { expect, test } from "@playwright/test";

/**
 * US3 / SC-004 — with the catalog unreachable the page degrades per section. A second production
 * server (port 3012) points its server-only API_URL at a closed port.
 */
const PORT = 3012;
const BASE = `http://localhost:${PORT}`;
let server: ChildProcess | undefined;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: { ...process.env, API_URL: "http://127.0.0.1:9/api/v1" },
    stdio: "ignore",
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(BASE)).status) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("API-down server did not start");
});

test.afterAll(() => {
  server?.kill();
});

test("API down: editorial content and search work; data sections show their error state", async ({ page }) => {
  const response = await page.goto(BASE + "/");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1, name: "Rent More. Own Less." })).toBeVisible();
  await expect(page.locator("section#how-it-works ol > li")).toHaveCount(4);
  await expect(page.locator("section#faq details").first()).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("Terms of service");

  await page.waitForFunction(() => document.querySelectorAll('[aria-busy="true"]').length === 0, null, { timeout: 20_000 });

  for (const [id, what] of [
    ["categories", "popular categories"],
    ["featured", "featured rentals"],
    ["recommended", "recommended rentals"],
    ["recent", "recently added rentals"],
  ] as const) {
    const alert = page.locator(`section#${id}`).getByRole("alert");
    await expect(alert).toContainText(`We couldn't load ${what}.`);
    await expect(alert.getByRole("button", { name: "Try again" })).toBeVisible();
  }
  // Non-essential sections and live extras are hidden.
  await expect(page.locator("section#locations")).toHaveCount(0);
  await expect(page.locator("section#providers")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Rentivo in numbers" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Category" })).toHaveCount(0);
  // No raw errors or internal addresses reach the visitor.
  await expect(page.locator("body")).not.toContainText("127.0.0.1");
  await expect(page.locator("body")).not.toContainText(/NETWORK_ERROR|ECONNREFUSED|stack/i);

  // Search still submits by keyword without the category field.
  await page.getByLabel("What do you need?").fill("van");
  await page.getByRole("button", { name: "Search" }).click();
  await page.waitForURL(/\/rentals\?q=van$/);
});
