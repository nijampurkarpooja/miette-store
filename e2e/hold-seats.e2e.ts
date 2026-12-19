import { randomInt, randomUUID } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { Pool } from "pg";
import { testDatabaseUrl } from "../scripts/test-database";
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

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`,
  });
});

test("a Guest books 2 Seats on a phone using only the keyboard", async ({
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

  const holdUrl = page.url();
  const pay = page.getByRole("button", { name: `Pay ${total}` });
  await page.getByRole("link", { name: "Back to Experience" }).focus();
  await page.keyboard.press("Tab");
  await expect(pay).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/booking\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "You're at the table",
  );
  const booking = page.getByRole("main");
  await expect(booking).toContainText(/MIE-[2-9A-Z]{5}/);
  await expect(booking).toContainText("2 Seats");
  await expect(booking).toContainText(total);
  await expect(booking).not.toContainText("Asha");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  const bookingUrl = page.url();
  await page.goto(holdUrl);
  await expect(page).toHaveURL(bookingUrl);
});

test("a Guest can try again when a payment doesn't go through", async ({
  page,
  request,
}) => {
  const { slug } = await findBookable(request);
  await page.goto(`/experiences/${slug}`);
  await page.getByLabel("Your name").fill("Asha");
  await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
  await page.getByRole("button", { name: /^Hold 1 Seat/ }).click();
  await expect(page).toHaveURL(/\/hold\//);

  await page.route("**/hold/*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback(),
  );
  const pay = page.getByRole("button", { name: /^Pay/ });
  await pay.click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "We couldn't confirm your payment" }),
  ).toBeVisible();
  await expect(pay).toHaveAttribute("aria-disabled", "false");

  const change = page.getByRole("button", { name: "Change Seats or Session" });
  await change.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "We couldn't end your Hold" }),
  ).toBeVisible();
  await expect(pay).toBeVisible();
});

test("a Guest can end their Hold to change Seats", async ({
  page,
  request,
}) => {
  const { slug } = await findBookable(request);
  await page.goto(`/experiences/${slug}`);
  const email = `${randomUUID()}@example.com`;
  async function holdSeats(seats: string) {
    await page.getByLabel("Your name").fill("Asha");
    await page.getByLabel("Seats", { exact: true }).selectOption(seats);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: /^Hold \d/ }).click();
  }
  await holdSeats("2");
  await expect(page).toHaveURL(/\/hold\//);
  const firstHold = page.url();

  await page.getByRole("button", { name: "Change Seats or Session" }).click();
  await expect(page).toHaveURL(`/experiences/${slug}#sessions`);
  await expect(page.getByLabel("Your name")).toHaveValue("Asha");
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await holdSeats("1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "We're holding 1 Seat for you",
  );

  await page.goto(firstHold);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your Hold has ended",
  );
});

for (const way of ["See more Experiences", "Back"]) {
  test(`the booking form is empty when a Guest returns from a Booking by ${way}`, async ({
    page,
    request,
  }) => {
    const { slug } = await findBookable(request);
    await page.goto("/experiences");
    const experience = page
      .locator(`a[href^="/experiences/${slug}"]`)
      .filter({ visible: true })
      .first();
    await experience.click();
    const name = page.getByRole("textbox", { name: "Your name" });
    const email = page.getByRole("textbox", { name: "Email" });
    await name.fill("Asha");
    await email.fill(`${randomUUID()}@example.com`);
    await page.getByRole("button", { name: /^Hold 1 Seat/ }).click();
    await page.getByRole("button", { name: /^Pay/ }).click();
    await expect(page).toHaveURL(/\/booking\//);

    if (way === "Back") {
      await page.goBack();
    } else {
      await page.getByRole("link", { name: way }).click();
      await experience.click();
    }
    await expect(page).toHaveURL(new RegExp(`/experiences/${slug}`));
    await expect(name).toHaveValue("");
    await expect(email).toHaveValue("");
  });
}

test("a Guest who already paid in another tab is taken to the Booking", async ({
  page,
  context,
  request,
}) => {
  const { slug } = await findBookable(request);
  await page.goto(`/experiences/${slug}`);
  await page.getByLabel("Your name").fill("Asha");
  await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
  await page.getByRole("button", { name: /^Hold 1 Seat/ }).click();
  const change = page.getByRole("button", { name: "Change Seats or Session" });
  await expect(change).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto(page.url());
  await otherTab.getByRole("button", { name: /^Pay/ }).click();
  await expect(otherTab).toHaveURL(/\/booking\//);

  await change.click();
  await expect(page).toHaveURL(otherTab.url());

  await page.goBack();
  await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
    "",
  );
});

test("a Guest who presses Pay after the Hold has ended sees that it ended", async ({
  page,
  request,
}) => {
  const { slug } = await findBookable(request);
  await page.goto(`/experiences/${slug}`);
  await page.getByLabel("Your name").fill("Asha");
  await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
  await page.getByRole("button", { name: /^Hold 1 Seat/ }).click();
  await expect(page).toHaveURL(/\/hold\//);
  const pay = page.getByRole("button", { name: /^Pay/ });
  await expect(pay).toBeVisible();

  const pool = new Pool({ connectionString: testDatabaseUrl("miette_e2e") });
  try {
    const { rowCount } = await pool.query(
      "update holds set expires_at = now() - interval '1 minute' where id = $1",
      [new URL(page.url()).pathname.split("/").at(-1)],
    );
    expect(rowCount).toBe(1);
  } finally {
    await pool.end();
  }

  await pay.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your Hold has ended",
  );
  await expect(pay).toHaveCount(0);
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
