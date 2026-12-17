import { expect, test } from "@playwright/test";

const phone = { width: 390, height: 844 };
const tablet = { width: 820, height: 1180 };
const desktop = { width: 1280, height: 800 };

test("mobile menu traps focus, closes on Escape and returns focus", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });

  await trigger.click();
  await expect(menu).toBeVisible();
  await expect(menu.locator(":focus")).toHaveCount(1);

  for (const key of ["Tab", "Shift+Tab"]) {
    for (let press = 0; press < 12; press++) {
      await page.keyboard.press(key);
      const escaped = await page.evaluate(() => {
        const focused = document.activeElement;
        return focused !== document.body && !focused?.closest("dialog");
      });
      expect(escaped, `${key} press ${press + 1} left the menu`).toBe(false);
    }
  }

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("menu closes from the Close button and from a chapter link", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });

  await trigger.click();
  await menu.getByRole("button", { name: "Close" }).click();
  await expect(menu).toBeHidden();

  await trigger.click();
  await menu.getByRole("link", { name: "Shop" }).click();
  await expect(menu).toBeHidden();
});

test("widening to desktop closes the menu and keeps focus on the page", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  const menu = page.getByRole("dialog", { name: "Menu" });

  await page.getByRole("button", { name: "Menu" }).click();
  await page.setViewportSize(desktop);

  await expect(menu).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();
});

test("desktop shows the spine and no menu button", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const spine = page.getByRole("navigation", { name: "Primary" });

  await expect(spine.getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
});

test("spine tooltip hides on Escape and returns on hover", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const link = page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Shop" });
  const tooltip = link.getByText("02 · Shop").locator("..");

  await link.hover();
  await expect(tooltip).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCSS("opacity", "0");
  await page.mouse.move(600, 400);
  await link.hover();
  await expect(tooltip).toHaveCSS("opacity", "1");
});

for (const [name, viewport] of Object.entries({ phone, tablet })) {
  test(`${name} shows the top bar and no spine`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Primary" }),
    ).toBeHidden();
  });
}

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("main")).toBeFocused();
});

test("unknown route returns 404 inside the site frame", async ({ page }) => {
  const response = await page.goto("/no-such-page");

  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found · Miette");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("crumbs");
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to homepage" }),
  ).toHaveAttribute("href", "/");
});

test("pages carry security headers that allow Razorpay Checkout", async ({
  request,
}) => {
  const headers = (await request.get("/")).headers();

  expect(headers["x-powered-by"]).toBeUndefined();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  const policy = headers["content-security-policy"];
  expect(policy).toContain("frame-src https://api.razorpay.com");
  expect(policy).toMatch(/script-src [^;]*https:\/\/checkout\.razorpay\.com/);
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).not.toContain("unsafe-eval");
});
