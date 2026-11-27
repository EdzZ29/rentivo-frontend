import { expect, test } from "@playwright/test";

/** US1 — understand Rentivo and start a search (quickstart 1–3, 10). */

function plusDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

for (const size of [
  { width: 360, height: 640 },
  { width: 1440, height: 900 },
]) {
  test(`logo, headline, value statement and search are in the first screen at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    const inFirstScreen = async (locator: ReturnType<typeof page.locator>) => {
      const box = await locator.boundingBox();
      expect(box, "element rendered").not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
    };
    await inFirstScreen(page.getByRole("banner").getByRole("link", { name: "Rentivo home" }));
    await inFirstScreen(page.getByRole("heading", { level: 1, name: "Rent More. Own Less." }));
    await inFirstScreen(page.getByText(/Rent cars, homes, gadgets and equipment/));
    await inFirstScreen(page.getByLabel("What do you need?"));
    await inFirstScreen(page.getByRole("button", { name: "Search" }));
  });
}

test("submitting keyword, category, city and dates navigates to /rentals with every value", async ({ page }) => {
  await page.goto("/");
  const start = plusDays(3);
  const end = plusDays(5);
  await page.getByLabel("What do you need?").fill("van");
  await page.getByRole("search").getByText("Cars and Vehicles", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "Cars and Vehicles" })).toBeChecked();
  await page.getByLabel("Location", { exact: true }).fill("Cebu City");
  await page.getByLabel("Pick-up").fill(start);
  await page.getByLabel("Return").fill(end);
  await page.getByRole("button", { name: "Search" }).click();
  await page.waitForURL(/\/rentals\?/);
  const url = new URL(page.url());
  expect(url.pathname).toBe("/rentals");
  expect(url.search).toBe(`?q=van&category=cars-and-vehicles&city=Cebu+City&start=${start}&end=${end}`);
});

test("an empty search goes to /rentals", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.waitForURL((url) => url.pathname === "/rentals");
  expect(new URL(page.url()).search).toBe("");
});

test("a search starts in at most 3 interactions (SC-002)", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("What do you need?").click(); // 1
  await page.keyboard.type("camera"); // 2
  await page.keyboard.press("Enter"); // 3
  await page.waitForURL(/\/rentals\?q=camera$/);
});

test("a return date before the pick-up date shows an inline error and stays", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pick-up").fill(plusDays(6));
  await page.getByLabel("Return").fill(plusDays(2));
  await page.getByRole("button", { name: "Search" }).click();
  const returnField = page.getByLabel("Return");
  await expect(returnField).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Return date must be after the pick-up date.")).toBeVisible();
  await expect(returnField).toBeFocused();
  expect(new URL(page.url()).pathname).toBe("/");
});

test("without JavaScript the form still submits to /rentals", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByLabel("What do you need?").fill("van");
  await page.getByLabel("What do you need?").press("Enter");
  // A native GET submission sends every field in page order (empty ones included).
  await page.waitForURL((url) => url.pathname === "/rentals" && url.searchParams.get("q") === "van");
  await context.close();
});

test("unknown pages show the branded 404 with a way home", async ({ page }) => {
  const response = await page.goto("/nope");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("isn't available");
  await page.getByRole("link", { name: "Back to home" }).click();
  await page.waitForURL((url) => url.pathname === "/");
});
