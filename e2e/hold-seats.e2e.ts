import { randomInt, randomUUID } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { experiences } from "../src/content/experiences";
import { formatPrice } from "../src/lib/money";
import type { SessionSummary } from "../src/lib/session-schema";

async function findBookable(request: APIRequestContext) {
  for (const { slug } of experiences) {
    const response = await request.get(`/api/experiences/${slug}/sessions`);
    const { sessions }: { sessions: SessionSummary[] } = await response.json();
    const session = sessions.find(({ status }) => status === "available");
    if (session && session.seatsLeft >= 2) return { slug, session };
  }
  throw new Error("No Experience has a Session with 2 Seats left");
}

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`,
  });
});

test("a Guest holds 2 Seats on a phone using only the keyboard", async ({
  page,
  request,
}) => {
  const { slug, session } = await findBookable(request);
  const total = formatPrice(2 * session.priceInPaise);
  await page.goto(`/experiences/${slug}`);
  await page.getByLabel("Session", { exact: true }).focus();

  await page.keyboard.press("Tab");
  await page.keyboard.type("Asha Kulkarni");
  await page.keyboard.press("Tab");
  await page.keyboard.type("2");
  await page.keyboard.press("Tab");
  await page.keyboard.type("asha@");
  await page.keyboard.press("Enter");

  const email = page.getByLabel("Email");
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/Enter an email address/);
  await expect(page.getByLabel("Your name")).toHaveValue("Asha Kulkarni");

  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(`${randomUUID()}@example.com`);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const submit = page.getByRole("button", {
    name: `Hold 2 Seats · ${total}`,
  });
  await expect(submit).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/hold\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "We're holding 2 Seats for you",
  );
  await expect(page.getByRole("timer")).toHaveText(
    /^(10:00|9:\d\d) left to pay$/,
  );
  await expect(page.getByRole("main")).toContainText(total);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  await page.getByRole("link", { name: "Change Seats or Session" }).click();
  await expect(submit).toBeVisible();
});

test("the booking form links to the privacy page", async ({
  page,
  request,
}) => {
  const { slug } = await findBookable(request);
  await page.goto(`/experiences/${slug}`);
  await page
    .getByRole("link", { name: "How we look after your details" })
    .click();
  await expect(page).toHaveURL("/privacy");
});

for (const { dates, message } of [
  { dates: 2, message: "Choose another date to continue." },
  { dates: 1, message: "there are no other dates with Seats yet." },
]) {
  test(`a Session that sells out keeps its date chosen, with ${dates} on sale`, async ({
    page,
    request,
  }) => {
    const { slug, session } = await findBookable(request);
    const sessions = Array.from({ length: dates }, () => ({
      ...session,
      id: randomUUID(),
    }));
    await page.route(`**/api/experiences/${slug}/sessions`, (route) =>
      route.fulfill({ json: { sessions } }),
    );
    await page.goto(`/experiences/${slug}`);
    await page.getByLabel("Your name").fill("Asha");
    await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
    await page.getByRole("button", { name: /^Hold 1 Seat/ }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: message }),
    ).toBeVisible();
    await expect(page.getByLabel("Session", { exact: true })).toHaveValue(
      sessions[0].id,
    );
    await expect(page.getByRole("button", { name: /^Hold/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
}

for (const id of ["not-an-id", "00000000-0000-4000-8000-000000000000"]) {
  test(`the Hold page shows Page not found for ${id}`, async ({ page }) => {
    await page.goto(`/hold/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Oh, crumbs!",
    );
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
  });
}
