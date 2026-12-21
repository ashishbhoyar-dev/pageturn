import { describe, expect, it } from "vitest";
import type { CartBook } from "@/features/cart/logic";
import { parseOrder } from "@/features/orders/schema";
import {
  EMPTY_SHIPPING,
  createCheckoutRequestSchema,
  type CheckoutRequest,
} from "./checkout-schema";
import {
  DECLINED_TEST_CARD,
  INSUFFICIENT_FUNDS_TEST_CARD,
  createOrder,
} from "./create-order";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const ID = "5b1f6c1e-0d3e-4a52-9b1c-1c3a9f5d7e11";

const catalog: Record<string, CartBook> = {
  "bk-001": {
    id: "bk-001",
    title: "The Quiet Orchard",
    author: "Marian Ellsworth",
    price: 16.99,
    format: "paperback",
    stock: 42,
    coverUrl: "https://picsum.photos/seed/pageturn-1/600/900",
  },
  "bk-003": {
    id: "bk-003",
    title: "Pocket Atlas",
    author: "A. Writer",
    price: 12.99,
    format: "ebook",
    stock: 999,
    coverUrl: "https://picsum.photos/seed/pageturn-3/600/900",
  },
  "bk-012": {
    id: "bk-012",
    title: "Low Stock",
    author: "A. Writer",
    price: 26,
    format: "hardcover",
    stock: 2,
    coverUrl: "https://picsum.photos/seed/pageturn-12/600/900",
  },
  "bk-004": {
    id: "bk-004",
    title: "Gone",
    author: "A. Writer",
    price: 10,
    format: "paperback",
    stock: 0,
    coverUrl: "https://picsum.photos/seed/pageturn-4/600/900",
  },
};

const deps = {
  getBook: (id: string) => catalog[id],
  now: () => NOW,
  newId: () => ID,
  newNumber: () => "PT-0A1B2C3D",
};

const usShipping = {
  ...EMPTY_SHIPPING,
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  line1: "12 Analytical Way",
  city: "San Francisco",
  state: "CA",
  postalCode: "94105",
};

const card = {
  cardholder: "Ada Lovelace",
  cardNumber: "4242 4242 4242 4242",
  expiry: "12/30",
  cvc: "987",
};

/** Two copies of bk-001: $33.98 + $4.99 US shipping = $38.97. */
function request(overrides: Record<string, unknown> = {}): CheckoutRequest {
  return createCheckoutRequestSchema(new Date(2026, 5, 15)).parse({
    items: [{ bookId: "bk-001", quantity: 2 }],
    promoCode: null,
    region: "us",
    expectedTotalCents: 3897,
    shipping: usShipping,
    payment: card,
    ...overrides,
  });
}

function okOrder(overrides: Record<string, unknown> = {}) {
  const result = createOrder(request(overrides), deps);
  if (!result.ok) throw new Error(`expected an order, got ${result.code}`);
  return result.order;
}

describe("createOrder: success", () => {
  it("prices the order from the catalog", () => {
    const order = okOrder();
    expect(order).toMatchObject({
      id: ID,
      number: "PT-0A1B2C3D",
      createdAt: "2026-06-15T12:00:00.000Z",
      status: "confirmed",
      region: "us",
      promoCode: null,
      subtotalCents: 3398,
      discountCents: 0,
      shippingCents: 499,
      totalCents: 3897,
    });
    expect(order.lines).toEqual([
      {
        bookId: "bk-001",
        title: "The Quiet Orchard",
        author: "Marian Ellsworth",
        format: "paperback",
        coverUrl: "https://picsum.photos/seed/pageturn-1/600/900",
        quantity: 2,
        unitCents: 1699,
        lineCents: 3398,
      },
    ]);
  });

  it("produces an order that satisfies the order schema", () => {
    expect(parseOrder(okOrder())).not.toBeNull();
  });

  it("keeps only the brand and last four digits of the card", () => {
    const order = okOrder();
    expect(order.payment).toEqual({
      brand: "visa",
      last4: "4242",
      cardholder: "Ada Lovelace",
    });
    const json = JSON.stringify(order);
    expect(json).not.toContain("4242424242424242");
    expect(json).not.toContain("4242 4242 4242 4242");
    expect(json).not.toContain("987"); // the CVC
    expect(json).not.toContain("cvc");
    expect(json).not.toContain("cardNumber");
  });

  it("applies a promo code (case-insensitively) and stores its canonical form", () => {
    const order = okOrder({ promoCode: "welcome10", expectedTotalCents: 3557 });
    expect(order.promoCode).toBe("WELCOME10");
    expect(order.discountCents).toBe(340);
    expect(order.totalCents).toBe(3557); // 3058 + 499
  });

  it("ships free over the threshold and with FREESHIP", () => {
    const big = okOrder({
      items: [{ bookId: "bk-001", quantity: 3 }],
      expectedTotalCents: 5097,
    });
    expect(big.shippingCents).toBe(0);
    const promo = okOrder({
      promoCode: "FREESHIP",
      expectedTotalCents: 3398,
    });
    expect(promo.shippingCents).toBe(0);
    expect(promo.promoCode).toBe("FREESHIP");
  });

  it("charges no shipping for digital-only orders", () => {
    const order = okOrder({
      items: [{ bookId: "bk-003", quantity: 1 }],
      expectedTotalCents: 1299,
    });
    expect(order.shippingCents).toBe(0);
    expect(order.totalCents).toBe(1299);
  });

  it("uses the Canadian rate for a Canadian address", () => {
    const order = okOrder({
      region: "ca",
      expectedTotalCents: 4397, // 3398 + 999
      shipping: {
        ...usShipping,
        country: "CA",
        state: "ON",
        postalCode: "K1A 0B1",
      },
    });
    expect(order.region).toBe("ca");
    expect(order.shippingCents).toBe(999);
  });

  it("does not record a promo that didn't take effect", () => {
    const order = okOrder({
      items: [{ bookId: "bk-003", quantity: 1 }],
      promoCode: "SAVE5", // needs $25 or more
      expectedTotalCents: 1299,
    });
    expect(order.promoCode).toBeNull();
    expect(order.discountCents).toBe(0);
  });
});

describe("createOrder: refusals", () => {
  it("refuses when the total the shopper saw is out of date", () => {
    const result = createOrder(request({ expectedTotalCents: 100 }), deps);
    expect(result).toEqual({
      ok: false,
      code: "price-changed",
      currentTotalCents: 3897,
    });
  });

  it("notices a price change in the catalog", () => {
    const repriced = {
      ...deps,
      getBook: (id: string) =>
        id === "bk-001" ? { ...catalog["bk-001"], price: 18 } : catalog[id],
    };
    const result = createOrder(request(), repriced);
    expect(result).toMatchObject({ ok: false, code: "price-changed" });
  });

  it("refuses unknown promo codes", () => {
    expect(createOrder(request({ promoCode: "BOGUS" }), deps)).toEqual({
      ok: false,
      code: "promo-invalid",
    });
  });

  it("refuses missing and out-of-stock books", () => {
    expect(
      createOrder(
        request({ items: [{ bookId: "bk-999", quantity: 1 }] }),
        deps,
      ),
    ).toEqual({ ok: false, code: "unavailable", bookIds: ["bk-999"] });
    expect(
      createOrder(
        request({ items: [{ bookId: "bk-004", quantity: 1 }] }),
        deps,
      ),
    ).toEqual({ ok: false, code: "unavailable", bookIds: ["bk-004"] });
  });

  it("refuses rather than selling fewer than requested", () => {
    const result = createOrder(
      request({ items: [{ bookId: "bk-012", quantity: 3 }] }),
      deps,
    );
    expect(result).toEqual({
      ok: false,
      code: "unavailable",
      bookIds: ["bk-012"],
    });
  });

  it("lists every unavailable book", () => {
    const result = createOrder(
      request({
        items: [
          { bookId: "bk-001", quantity: 1 },
          { bookId: "bk-004", quantity: 1 },
          { bookId: "bk-012", quantity: 5 },
        ],
      }),
      deps,
    );
    expect(result).toEqual({
      ok: false,
      code: "unavailable",
      bookIds: ["bk-004", "bk-012"],
    });
  });

  it("simulates a declined card", () => {
    const result = createOrder(
      request({ payment: { ...card, cardNumber: DECLINED_TEST_CARD } }),
      deps,
    );
    expect(result).toEqual({ ok: false, code: "card-declined" });
  });

  it("simulates insufficient funds, spaces or not", () => {
    const result = createOrder(
      request({
        payment: {
          ...card,
          cardNumber: "4000 0000 0000 9995",
        },
      }),
      deps,
    );
    expect(INSUFFICIENT_FUNDS_TEST_CARD).toBe("4000000000009995");
    expect(result).toEqual({ ok: false, code: "insufficient-funds" });
  });

  it("checks the price before the payment outcome", () => {
    const result = createOrder(
      request({
        expectedTotalCents: 1,
        payment: { ...card, cardNumber: DECLINED_TEST_CARD },
      }),
      deps,
    );
    expect(result).toMatchObject({ ok: false, code: "price-changed" });
  });
});
