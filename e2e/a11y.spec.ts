import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Automated WCAG 2.2 AA audit with axe-core. Every page is scanned in light
 * and dark themes, and on a phone-sized viewport, plus the interactive states
 * (open menus, checkout steps) that hold most of the form and dialog markup.
 * Automated checks catch roughly a third of accessibility problems: they
 * complement, and do not replace, manual keyboard and screen reader testing.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map((n) => ({
      target: n.target.join(" "),
      html: n.html.slice(0, 160),
      detail: n.failureSummary?.split("\n").slice(1, 3).join(" ").trim(),
    })),
  }));
  expect(summary, `${label}: accessibility violations`).toEqual([]);
}

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript((value) => {
    localStorage.setItem("theme", value);
  }, theme);
}

async function addBookToCart(page: Page) {
  await page.goto("/catalog?q=Quiet+Orchard");
  await page
    .getByRole("button", { name: "Add to cart: The Quiet Orchard" })
    .click();
}

const PAGES = [
  ["home", "/"],
  ["catalog", "/catalog"],
  ["catalog with search", "/catalog?q=orchard&genre=fiction"],
  ["book detail", "/books/bk-001"],
  ["empty cart", "/cart"],
  ["wishlist", "/wishlist"],
  ["sign in", "/sign-in"],
  ["sign up", "/sign-up"],
  ["order history", "/orders"],
  ["not found", "/this-page-does-not-exist"],
] as const;

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => setTheme(page, theme));

    for (const [name, path] of PAGES) {
      test(`${name} page`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await audit(page, `${name} (${theme})`);
      });
    }

    test("cart with an item and the checkout steps", async ({ page }) => {
      await addBookToCart(page);
      await page.goto("/cart");
      await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
      await audit(page, `cart (${theme})`);

      await page.getByRole("link", { name: "Checkout" }).click();
      await expect(
        page.getByRole("heading", { name: /Shipping details/ }),
      ).toBeVisible();
      await audit(page, `checkout shipping (${theme})`);

      // Error summary state.
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(
        page.getByRole("heading", { name: /problems with your details/ }),
      ).toBeVisible();
      await audit(page, `checkout shipping errors (${theme})`);

      await page.getByLabel("Full name").fill("Ada Lovelace");
      await page.getByLabel("Email").fill("ada@example.com");
      await page.getByLabel("Country").selectOption("US");
      await page.getByLabel("Street address").fill("12 Example Street");
      await page.getByLabel("City").fill("Springfield");
      await page.getByLabel("State").selectOption("IL");
      await page.getByLabel("ZIP code").fill("62701");
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(page.getByLabel("Card number")).toBeVisible();
      await audit(page, `checkout payment (${theme})`);

      await page.getByLabel("Name on card").fill("Ada Lovelace");
      await page.getByLabel("Card number").fill("4242424242424242");
      await page.getByLabel("Expiry date").fill("1235");
      await page.getByLabel("Security code").fill("123");
      await page.getByRole("button", { name: "Review order" }).click();
      await expect(
        page.getByRole("button", { name: "Place order" }),
      ).toBeVisible();
      await audit(page, `checkout review (${theme})`);

      await page.getByRole("button", { name: "Place order" }).click();
      await expect(page.getByTestId("order-number")).toBeVisible();
      await audit(page, `confirmation (${theme})`);

      await page.goto("/orders");
      await page.getByText(/^PT-[0-9A-F]{8}$/).click();
      await audit(page, `order history expanded (${theme})`);
    });

    test("wishlist with a saved book", async ({ page }) => {
      await page.goto("/books/bk-001");
      await page.getByRole("button", { name: "Save to wishlist" }).click();
      await page.goto("/wishlist");
      await expect(
        page.getByRole("button", { name: /Remove .* from wishlist/ }),
      ).toBeVisible();
      await audit(page, `wishlist with item (${theme})`);
    });

    test("sign in and sign up validation errors", async ({ page }) => {
      for (const path of ["/sign-in", "/sign-up"]) {
        await page.goto(path);
        await page
          .getByRole("button", { name: /Sign in|Create account/ })
          .last()
          .click();
        await expect(page.getByRole("heading", { level: 3 })).toBeVisible();
        await audit(page, `${path} errors (${theme})`);
      }
    });
  });
}

test.describe("phone viewport", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  for (const [name, path] of PAGES) {
    test(`${name} page`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await audit(page, `${name} (mobile)`);
    });
  }

  test("mobile menu and filters", async ({ page }) => {
    await page.goto("/catalog");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await audit(page, "mobile menu");
  });

  test("cart drawer", async ({ page }) => {
    await addBookToCart(page);
    await page.getByRole("button", { name: /^Cart, \d+ items?$/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await audit(page, "cart drawer");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no animation or smooth scrolling runs when the user prefers reduced motion", async ({
    page,
  }) => {
    await page.goto("/catalog");
    await page.waitForLoadState("networkidle");
    const offenders = await page.evaluate(() => {
      const bad: string[] = [];
      for (const el of document.querySelectorAll("*")) {
        const s = getComputedStyle(el);
        const animated =
          s.animationName !== "none" &&
          parseFloat(s.animationDuration) > 0.01 &&
          s.animationIterationCount !== "1";
        const transitioned = s.transitionDuration
          .split(",")
          .some((d) => parseFloat(d) > 0.01);
        if (animated || transitioned) {
          bad.push(
            `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`,
          );
        }
      }
      if (
        getComputedStyle(document.documentElement).scrollBehavior !== "auto"
      ) {
        bad.push("html scroll-behavior");
      }
      return bad.slice(0, 10);
    });
    expect(offenders).toEqual([]);
  });
});
