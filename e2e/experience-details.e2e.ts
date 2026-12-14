import { expect, test } from "@playwright/test";

test("an Experience page shows its title, heading and price", async ({
  page,
}) => {
  await page.goto("/experiences/riso-poster-night");

  await expect(page).toHaveTitle("Riso Poster Night · Miette");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /riso-style ink layers/,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Riso Poster Night",
  );
  await expect(page.getByRole("main")).toContainText("₹1,200");
  await expect(page.getByRole("main")).toContainText("taxes included");
});

test("an Experience with photos shows all four of them", async ({ page }) => {
  await page.goto("/experiences/riso-poster-night");

  const images = page.getByRole("main").getByRole("img");
  await expect(images).toHaveCount(4);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).not.toHaveJSProperty("naturalWidth", 0);
  }
});

test("an unknown Experience returns 404", async ({ page }) => {
  const response = await page.goto("/experiences/no-such-experience");

  expect(response?.status()).toBe(404);
});

test("an Experience still waiting for photos shows one image", async ({
  page,
}) => {
  await page.goto("/experiences/pocket-zine-afternoon");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pocket Zine Afternoon",
  );
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(1);
});
