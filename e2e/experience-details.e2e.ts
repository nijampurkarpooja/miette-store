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
  await expect(page.locator("h1 em")).toHaveText("Poster");
  await expect(page.getByRole("main")).toContainText("₹1,200");
  await expect(page.getByRole("main")).toContainText("taxes included");
});

for (const slug of ["riso-poster-night", "pocket-zine-afternoon"]) {
  test(`${slug} shows all four photos and the Host portrait`, async ({
    page,
  }) => {
    await page.goto(`/experiences/${slug}`);

    const images = page.getByRole("main").getByRole("img");
    await expect(images).toHaveCount(5);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).not.toHaveJSProperty("naturalWidth", 0);
    }
  });
}

test("an Experience page shows its Host's bio and the location", async ({
  page,
}) => {
  await page.goto("/experiences/riso-poster-night");

  await expect(page.getByRole("main")).toContainText(
    "Ira likes colour that lands a little off the line",
  );
  await expect(page.getByRole("main")).toContainText("Miette, Erandwane, Pune");
  await expect(page.getByRole("main")).toContainText("Paper in a few sizes");
  await expect(
    page.getByRole("heading", { level: 2, name: "Demo content" }),
  ).toBeVisible();
});

test("an Experience page tells its story in three steps", async ({ page }) => {
  await page.goto("/experiences/riso-poster-night");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", {
      level: 2,
      name: "Two inks, a few shapes and one happy overlap",
    }),
  ).toBeVisible();
  await expect(main).toContainText("Nobody needs to draw well here.");
  await expect(
    main.locator("ol").getByRole("heading", { level: 3 }),
  ).toHaveText([
    "Find your shapes",
    "One ink, then another",
    "Carry your posters home",
  ]);
  await expect(main.locator("ol > li")).toContainText([
    "01 · Cut",
    "02 · Layer",
    "03 · Keep",
  ]);
});

test("an Experience page captions its print and story images", async ({
  page,
}) => {
  await page.goto("/experiences/riso-poster-night");

  const captions = page.getByRole("main").locator("figcaption");
  await expect(captions).toHaveText([
    "Happy overlaps welcome",
    "First ink, rolling on",
    "Your posters, edges and all",
  ]);
  for (const caption of await captions.all()) {
    await expect(caption).toBeVisible();
  }
});

test("an unknown Experience returns 404", async ({ page }) => {
  const response = await page.goto("/experiences/no-such-experience");

  expect(response?.status()).toBe(404);
});

test("the print card straightens on hover", async ({ page }) => {
  await page.goto("/experiences/riso-poster-night");

  const print = page.getByRole("main").getByRole("figure").first();
  await print.hover();

  await expect(print).toHaveCSS("rotate", "0deg");
});

test("the print card stays tilted on hover with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/experiences/riso-poster-night");

  const print = page.getByRole("main").getByRole("figure").first();
  await print.hover();
  await page.waitForTimeout(500);

  await expect(print).toHaveCSS("rotate", "-2deg");
});
