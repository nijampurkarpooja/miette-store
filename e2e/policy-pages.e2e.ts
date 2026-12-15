import { expect, test } from "@playwright/test";

const pages = [
  {
    link: "Privacy",
    path: "/privacy",
    heading: "How we look after your details.",
    description:
      "What Miette collects when you book, join a waitlist, send a Postcard or join the Zine Dispatch, and when it is deleted.",
    statements: [
      "deleted 90 days after the Session",
      "when that Session's waitlist closes",
      "hold no name or email",
    ],
  },
  {
    link: "Refunds and cancellation",
    path: "/refunds",
    heading: "Plans change, tables fill slowly.",
    description:
      "How to make a Cancellation for a Miette Booking, and when it is refunded in full.",
    statements: [
      "at least 48 hours before the Session starts",
      "Inside 48 hours there is no refund",
    ],
  },
];

for (const { link, path, heading, description, statements } of pages) {
  test(`the footer link reaches the ${link} page`, async ({ page }) => {
    await page.goto("/");

    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: link, exact: true })
      .click();

    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page).toHaveTitle(`${link} · Miette`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      description,
    );
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    for (const text of statements) {
      await expect(page.getByRole("main")).toContainText(text);
    }
    await expect(
      page.getByRole("heading", { level: 2, name: "Demo content" }),
    ).toBeVisible();
  });
}
