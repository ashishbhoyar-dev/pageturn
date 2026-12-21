import { describe, expect, it } from "vitest";
import {
  EMPTY_SHIPPING,
  createCheckoutRequestSchema,
  createPaymentSchema,
  detectCardBrand,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isExpiryValid,
  isValidPostalCode,
  maskedCard,
  parseExpiry,
  passesLuhn,
  regionForCountry,
  shippingSchema,
} from "./checkout-schema";

const NOW = new Date(2026, 5, 15); // 15 June 2026

const goodShipping = {
  ...EMPTY_SHIPPING,
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  line1: "12 Analytical Way",
  city: "San Francisco",
  state: "CA",
  postalCode: "94105",
};

const goodPayment = {
  cardholder: "Ada Lovelace",
  cardNumber: "4242 4242 4242 4242",
  expiry: "12/30",
  cvc: "123",
};

function issuesOf(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[] }[] };
}) {
  return (result.error?.issues ?? []).map((i) => i.path.join("."));
}

describe("luhn and card helpers", () => {
  it("accepts well-known test numbers", () => {
    for (const n of [
      "4242424242424242",
      "5555555555554444",
      "378282246310005",
      "6011111111111117",
      "4000000000000002",
    ]) {
      expect(passesLuhn(n), n).toBe(true);
    }
  });

  it("rejects a single wrong digit and non-digits", () => {
    expect(passesLuhn("4242424242424241")).toBe(false);
    expect(passesLuhn("4242 4242 4242 4243")).toBe(false);
    expect(passesLuhn("abcd")).toBe(false);
    expect(passesLuhn("")).toBe(false);
  });

  it("ignores spaces and hyphens", () => {
    expect(digitsOnly("4242-4242 4242-4242")).toBe("4242424242424242");
    expect(passesLuhn("4242-4242-4242-4242")).toBe(true);
  });

  it("detects brands", () => {
    expect(detectCardBrand("4242424242424242")).toBe("visa");
    expect(detectCardBrand("5555555555554444")).toBe("mastercard");
    expect(detectCardBrand("2223003122003222")).toBe("mastercard");
    expect(detectCardBrand("378282246310005")).toBe("amex");
    expect(detectCardBrand("6011111111111117")).toBe("discover");
    expect(detectCardBrand("9999")).toBe("card");
  });

  it("formats card numbers in groups, Amex as 4-6-5", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("42424")).toBe("4242 4");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatCardNumber("4242abc")).toBe("4242");
  });

  it("masks cards without the full number", () => {
    expect(maskedCard("visa", "4242")).toBe("Visa ending in 4242");
  });
});

describe("expiry", () => {
  it("formats while typing", () => {
    expect(formatExpiry("1")).toBe("1");
    expect(formatExpiry("3")).toBe("03/");
    expect(formatExpiry("12")).toBe("12/");
    expect(formatExpiry("123")).toBe("12/3");
    expect(formatExpiry("1230")).toBe("12/30");
    expect(formatExpiry("12301")).toBe("12/30");
  });

  it("lets the slash be deleted", () => {
    expect(formatExpiry("12", "12/")).toBe("12");
  });

  it("parses strictly", () => {
    expect(parseExpiry("12/30")).toEqual({ month: 12, year: 2030 });
    expect(parseExpiry("1/30")).toBeNull();
    expect(parseExpiry("13/30")).toBeNull();
    expect(parseExpiry("00/30")).toBeNull();
    expect(parseExpiry("12/2030")).toBeNull();
  });

  it("is valid through the end of the expiry month", () => {
    expect(isExpiryValid("06/26", NOW)).toBe(true);
    expect(isExpiryValid("05/26", NOW)).toBe(false);
    expect(isExpiryValid("12/25", NOW)).toBe(false);
    expect(isExpiryValid("07/26", NOW)).toBe(true);
  });

  it("rejects dates more than 20 years ahead", () => {
    expect(isExpiryValid("06/46", NOW)).toBe(true);
    expect(isExpiryValid("07/46", NOW)).toBe(false);
  });
});

describe("payment schema", () => {
  const schema = createPaymentSchema(NOW);

  it("accepts a valid card", () => {
    expect(schema.safeParse(goodPayment).success).toBe(true);
  });

  it("reports each failing field", () => {
    const result = schema.safeParse({
      cardholder: "",
      cardNumber: "",
      expiry: "",
      cvc: "",
    });
    expect(issuesOf(result).sort()).toEqual(
      ["cardNumber", "cardholder", "cvc", "expiry"].sort(),
    );
  });

  it("rejects a bad checksum, expired cards and bad CVC", () => {
    expect(
      issuesOf(
        schema.safeParse({ ...goodPayment, cardNumber: "4242424242424241" }),
      ),
    ).toEqual(["cardNumber"]);
    expect(
      issuesOf(schema.safeParse({ ...goodPayment, expiry: "01/26" })),
    ).toEqual(["expiry"]);
    expect(issuesOf(schema.safeParse({ ...goodPayment, cvc: "12" }))).toEqual([
      "cvc",
    ]);
    expect(issuesOf(schema.safeParse({ ...goodPayment, cvc: "12a" }))).toEqual([
      "cvc",
    ]);
  });

  it("wants a 4 digit code on Amex and 3 elsewhere", () => {
    const amex = { ...goodPayment, cardNumber: "3782 822463 10005" };
    expect(schema.safeParse({ ...amex, cvc: "1234" }).success).toBe(true);
    expect(issuesOf(schema.safeParse({ ...amex, cvc: "123" }))).toEqual([
      "cvc",
    ]);
    expect(issuesOf(schema.safeParse({ ...goodPayment, cvc: "1234" }))).toEqual(
      ["cvc"],
    );
  });

  it("rejects digits and markup in the cardholder name", () => {
    expect(
      schema.safeParse({ ...goodPayment, cardholder: "A<script>" }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ ...goodPayment, cardholder: "Ada 2" }).success,
    ).toBe(false);
  });
});

describe("shipping schema", () => {
  it("accepts a valid US address and trims", () => {
    const parsed = shippingSchema.safeParse({
      ...goodShipping,
      fullName: "  Ada Lovelace ",
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.fullName).toBe("Ada Lovelace");
  });

  it("requires the basics", () => {
    const result = shippingSchema.safeParse(EMPTY_SHIPPING);
    expect(issuesOf(result)).toEqual(
      expect.arrayContaining([
        "fullName",
        "email",
        "line1",
        "city",
        "state",
        "postalCode",
      ]),
    );
  });

  it("validates postal codes per country", () => {
    expect(isValidPostalCode("US", "94105")).toBe(true);
    expect(isValidPostalCode("US", "94105-1234")).toBe(true);
    expect(isValidPostalCode("US", "9410")).toBe(false);
    expect(isValidPostalCode("CA", "K1A 0B1")).toBe(true);
    expect(isValidPostalCode("CA", "k1a0b1")).toBe(true);
    expect(isValidPostalCode("CA", "94105")).toBe(false);
    expect(isValidPostalCode("GB", "SW1A 1AA")).toBe(true);
    expect(isValidPostalCode("GB", "!!")).toBe(false);
  });

  it("requires a real state or province for US and Canada only", () => {
    expect(
      issuesOf(shippingSchema.safeParse({ ...goodShipping, state: "ZZ" })),
    ).toEqual(["state"]);
    expect(
      issuesOf(
        shippingSchema.safeParse({
          ...goodShipping,
          country: "CA",
          state: "CA", // California is not a province
          postalCode: "K1A 0B1",
        }),
      ),
    ).toEqual(["state"]);
    expect(
      shippingSchema.safeParse({
        ...goodShipping,
        country: "GB",
        state: "",
        postalCode: "SW1A 1AA",
      }).success,
    ).toBe(true);
  });

  it("validates email and optional phone", () => {
    expect(
      issuesOf(shippingSchema.safeParse({ ...goodShipping, email: "nope" })),
    ).toEqual(["email"]);
    expect(
      shippingSchema.safeParse({ ...goodShipping, phone: "+1 (415) 555-0100" })
        .success,
    ).toBe(true);
    expect(
      issuesOf(shippingSchema.safeParse({ ...goodShipping, phone: "abc" })),
    ).toEqual(["phone"]);
  });

  it("rejects unknown countries and markup in names", () => {
    expect(
      shippingSchema.safeParse({ ...goodShipping, country: "ZZ" }).success,
    ).toBe(false);
    expect(
      shippingSchema.safeParse({ ...goodShipping, fullName: "<b>Ada</b>" })
        .success,
    ).toBe(false);
  });

  it("maps countries to shipping regions", () => {
    expect(regionForCountry("US")).toBe("us");
    expect(regionForCountry("CA")).toBe("ca");
    expect(regionForCountry("GB")).toBe("intl");
  });
});

describe("checkout request schema", () => {
  const schema = createCheckoutRequestSchema(NOW);
  const good = {
    items: [{ bookId: "bk-001", quantity: 2 }],
    promoCode: null,
    region: "us",
    expectedTotalCents: 3898,
    shipping: goodShipping,
    payment: goodPayment,
  };

  it("accepts a valid request", () => {
    expect(schema.safeParse(good).success).toBe(true);
  });

  it("rejects extra keys, empty and duplicate items, bad quantities", () => {
    expect(schema.safeParse({ ...good, admin: true }).success).toBe(false);
    expect(schema.safeParse({ ...good, items: [] }).success).toBe(false);
    expect(
      schema.safeParse({
        ...good,
        items: [
          { bookId: "bk-001", quantity: 1 },
          { bookId: "bk-001", quantity: 1 },
        ],
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ ...good, items: [{ bookId: "bk-001", quantity: 11 }] })
        .success,
    ).toBe(false);
    expect(
      schema.safeParse({
        ...good,
        items: [{ bookId: "../etc", quantity: 1 }],
      }).success,
    ).toBe(false);
  });

  it("requires the region to match the destination country", () => {
    expect(schema.safeParse({ ...good, region: "ca" }).success).toBe(false);
  });

  it("rejects a negative or fractional expected total", () => {
    expect(schema.safeParse({ ...good, expectedTotalCents: -1 }).success).toBe(
      false,
    );
    expect(
      schema.safeParse({ ...good, expectedTotalCents: 10.5 }).success,
    ).toBe(false);
  });
});
