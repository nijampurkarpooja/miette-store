import { expect, test } from "@playwright/test";

test("an Experience outside the Rotation answers 404", async ({ page }) => {
  const unscheduled = await page.goto("/experiences/gouache-postcards");
  expect(unscheduled?.status()).toBe(404);
  const unknown = await page.goto("/experiences/no-such-experience");
  expect(unknown?.status()).toBe(404);
});

test("pressing a craft pill shows only that craft", async ({ page }) => {
  await page.goto("/experiences");
  await page.getByRole("button", { name: "Printmaking" }).click();

  await expect(page.getByRole("status")).toHaveText("Showing Printmaking");
  await expect(page.locator('[data-category="paper"]:visible')).toHaveCount(0);
  await expect(
    page.locator('[data-category="printmaking"]:visible').first(),
  ).toBeVisible();
});
