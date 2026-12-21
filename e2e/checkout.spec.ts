import { expect, test } from "@playwright/test";

/**
 * Search -> add to cart -> checkout, as a shopper would do it. Runs against
 * the mock store: the test card is the one the payment step documents, and the
 * address is fictional. Nothing is charged or shipped.
 */

const BOOK_TITLE = "The Quiet Orchard";

test("search, add to cart, check out", async ({ page }) => {
  await page.goto("/");

  // Search from the header.
  await page
    .getByRole("searchbox", { name: "Search books" })
    .first()
    .fill("Quiet Orchard");
  await page
    .getByRole("button", { name: "Search", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/catalog\?q=Quiet(\+|%20)Orchard/);
  await expect(page.getByText("1 book", { exact: true })).toBeVisible();

  // Add the only result to the cart.
  await page
    .getByRole("button", { name: `Add to cart: ${BOOK_TITLE}` })
    .click();
  await expect(
    page.getByRole("button", { name: "Cart, 1 item" }),
  ).toBeVisible();

  // Cart page lists it and offers checkout.
  await page.goto("/cart");
  await expect(
    page.getByRole("link", { name: BOOK_TITLE }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  // Step 1: shipping.
  await expect(
    page.getByRole("heading", { name: /Shipping details/ }),
  ).toBeVisible();
  await page.getByLabel("Full name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Country").selectOption("US");
  await page.getByLabel("Street address").fill("12 Example Street");
  await page.getByLabel("City").fill("Springfield");
  await page.getByLabel("State").selectOption("IL");
  await page.getByLabel("ZIP code").fill("62701");
  await page.getByRole("button", { name: "Continue to payment" }).click();

  // Step 2: payment (the documented demo test card).
  await expect(page.getByRole("heading", { name: /Payment/ })).toBeVisible();
  await page.getByLabel("Name on card").fill("Ada Lovelace");
  await page.getByLabel("Card number").fill("4242424242424242");
  await page.getByLabel("Expiry date").fill("1235");
  await page.getByLabel("Security code").fill("123");
  await page.getByRole("button", { name: "Review order" }).click();

  // Step 3: review, then place the order.
  await expect(
    page.getByRole("heading", { name: /Review your order/ }),
  ).toBeVisible();
  await expect(page.getByText("Visa ending in 4242")).toBeVisible();
  await page.getByRole("button", { name: "Place order" }).click();

  // Confirmation shows the order number and the item.
  await expect(page).toHaveURL(/\/checkout\/confirmation\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: /Thank you, Ada!/ }),
  ).toBeVisible();
  await expect(page.getByTestId("order-number")).toHaveText(/^PT-[0-9A-F]{8}$/);
  await expect(page.getByRole("link", { name: BOOK_TITLE })).toBeVisible();

  // The cart is empty afterwards and the order is in the history.
  await expect(
    page.getByRole("button", { name: "Cart, 0 items" }),
  ).toBeVisible();
  await page.goto("/orders");
  await expect(page.getByText(/^PT-[0-9A-F]{8}$/)).toBeVisible();
});

test("checkout shows an error summary for bad shipping details", async ({
  page,
}) => {
  await page.goto("/catalog?q=Quiet+Orchard");
  await page
    .getByRole("button", { name: `Add to cart: ${BOOK_TITLE}` })
    .click();
  await page.goto("/checkout");

  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(
    page.getByRole("heading", { name: /problems with your details/ }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /Payment/ })).toBeHidden();
});

test("a declined card keeps the shopper on the payment step", async ({
  page,
}) => {
  await page.goto("/catalog?q=Quiet+Orchard");
  await page
    .getByRole("button", { name: `Add to cart: ${BOOK_TITLE}` })
    .click();
  await page.goto("/checkout");

  await page.getByLabel("Full name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Country").selectOption("US");
  await page.getByLabel("Street address").fill("12 Example Street");
  await page.getByLabel("City").fill("Springfield");
  await page.getByLabel("State").selectOption("IL");
  await page.getByLabel("ZIP code").fill("62701");
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await page.getByLabel("Name on card").fill("Ada Lovelace");
  await page.getByLabel("Card number").fill("4000000000000002");
  await page.getByLabel("Expiry date").fill("1235");
  await page.getByLabel("Security code").fill("123");
  await page.getByRole("button", { name: "Review order" }).click();
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(
    page.getByRole("alert").filter({ hasText: /declined/ }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});
