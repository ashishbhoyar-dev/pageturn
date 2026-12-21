import { z } from "zod";
import { SHIPPING_REGIONS, type ShippingRegion } from "@/features/cart/logic";
import type { CardBrand } from "@/features/orders/schema";
import { CA_PROVINCES, INTL_COUNTRIES, US_STATES } from "./address-data";

/**
 * Checkout validation: pure functions and zod schemas, shared by the forms
 * (browser) and `POST /api/orders` (server). The server never trusts the
 * browser's validation; it runs the same schemas again.
 *
 * PAYMENT IS A MOCK. Nothing here talks to a payment provider, and a real
 * integration must collect card details in the provider's hosted fields so
 * they never reach this app at all.
 */

/* ----------------------------------------------------------------- address */

export const COUNTRY_CODES = [
  "US",
  "CA",
  ...INTL_COUNTRIES.map((c) => c.code),
] as const;

export type CountryCode = (typeof COUNTRY_CODES)[number];

/** The shipping rate that applies to a destination country. */
export function regionForCountry(country: string): ShippingRegion {
  if (country === "US") return "us";
  if (country === "CA") return "ca";
  return "intl";
}

/** A sensible default destination for a shipping region. */
export function defaultCountryFor(region: ShippingRegion): CountryCode {
  return region === "us" ? "US" : region === "ca" ? "CA" : "GB";
}

const US_POSTAL = /^\d{5}(-\d{4})?$/;
const CA_POSTAL = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const INTL_POSTAL = /^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/;

export function isValidPostalCode(country: string, postalCode: string) {
  const value = postalCode.trim();
  if (country === "US") return US_POSTAL.test(value);
  if (country === "CA") return CA_POSTAL.test(value);
  return INTL_POSTAL.test(value);
}

/** A trimmed required string. Empty says "Enter ..."; too short/long say why. */
const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, {
      error: (issue) =>
        issue.input === ""
          ? `Enter ${label.toLowerCase()}.`
          : `${label} is too short.`,
    })
    .max(max, `${label} is too long.`);

export const shippingSchema = z
  .object({
    fullName: trimmed(2, 100, "Full name").regex(
      /^[^<>]*$/,
      "Full name can't contain < or >.",
    ),
    email: z
      .string()
      .trim()
      .max(254, "Email is too long.")
      .pipe(z.email("Enter a valid email address.")),
    phone: z
      .string()
      .trim()
      .max(30, "Phone number is too long.")
      .refine(
        (v) =>
          v === "" ||
          (/^[+()\d\s.-]+$/.test(v) && v.replace(/\D/g, "").length >= 7),
        "Enter a valid phone number, or leave it blank.",
      ),
    line1: trimmed(3, 120, "Street address"),
    line2: z.string().trim().max(120, "Address line 2 is too long."),
    city: trimmed(2, 80, "City"),
    state: z.string().trim().max(80, "State or region is too long."),
    postalCode: z.string().trim().min(1, "Enter a postal code."),
    country: z.enum(COUNTRY_CODES, "Choose a country."),
    note: z.string().trim().max(300, "Keep the note under 300 characters."),
  })
  .superRefine((value, ctx) => {
    const { country, state, postalCode } = value;
    if (country === "US" || country === "CA") {
      const list = country === "US" ? US_STATES : CA_PROVINCES;
      if (!list.some((r) => r.code === state)) {
        ctx.addIssue({
          code: "custom",
          path: ["state"],
          message: country === "US" ? "Choose a state." : "Choose a province.",
        });
      }
    }
    if (postalCode && !isValidPostalCode(country, postalCode)) {
      ctx.addIssue({
        code: "custom",
        path: ["postalCode"],
        message:
          country === "US"
            ? "Enter a ZIP code like 94105 or 94105-1234."
            : country === "CA"
              ? "Enter a postal code like K1A 0B1."
              : "Enter a valid postal code.",
      });
    }
  });

export type ShippingInput = z.infer<typeof shippingSchema>;

export const EMPTY_SHIPPING: ShippingInput = {
  fullName: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
  note: "",
};

/* ----------------------------------------------------------------- payment */

/** Removes spaces and hyphens people type between card digits. */
export function digitsOnly(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export function detectCardBrand(number: string): CardBrand {
  const n = digitsOnly(number);
  if (/^4/.test(n)) return "visa";
  if (/^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/.test(n)) {
    return "mastercard";
  }
  if (/^3[47]/.test(n)) return "amex";
  if (/^(6011|65|64[4-9])/.test(n)) return "discover";
  return "card";
}

export const CARD_BRAND_LABELS: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  card: "Card",
};

/** The Luhn checksum every real card number satisfies. */
export function passesLuhn(number: string): boolean {
  const n = digitsOnly(number);
  if (!/^\d+$/.test(n)) return false;
  let sum = 0;
  let double = false;
  for (let i = n.length - 1; i >= 0; i--) {
    let digit = n.charCodeAt(i) - 48;
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Groups digits for display: 4-6-5 for Amex, otherwise groups of four. */
export function formatCardNumber(raw: string): string {
  const n = digitsOnly(raw).replace(/\D/g, "");
  if (detectCardBrand(n) === "amex") {
    return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)]
      .filter(Boolean)
      .join(" ");
  }
  return (n.slice(0, 19).match(/.{1,4}/g) ?? []).join(" ");
}

/** Turns typing into `MM/YY`: "1228" -> "12/28", "3" -> "03/". */
export function formatExpiry(raw: string, previous = ""): string {
  let digits = raw.replace(/\D/g, "").slice(0, 4);
  // A first digit above 1 can only be a single-digit month.
  if (digits.length === 1 && digits > "1") digits = `0${digits}`;
  if (digits.length < 2) return digits;
  if (digits.length === 2) {
    // Let people delete the slash without it popping straight back.
    return raw.length < previous.length ? digits : `${digits}/`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function parseExpiry(
  value: string,
): { month: number; year: number } | null {
  const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(value.trim());
  if (!match) return null;
  return { month: Number(match[1]), year: 2000 + Number(match[2]) };
}

/** A card is good through the last day of its expiry month. */
export function isExpiryValid(value: string, now: Date): boolean {
  const parsed = parseExpiry(value);
  if (!parsed) return false;
  const index = parsed.year * 12 + parsed.month;
  const current = now.getFullYear() * 12 + now.getMonth() + 1;
  return index >= current && index <= current + 12 * 20;
}

/** The first thing wrong with a card number, or `null` when it is fine. */
function cardNumberProblem(value: string): string | null {
  const n = digitsOnly(value);
  if (n.length === 0) return "Enter your card number.";
  if (!/^\d{12,19}$/.test(n)) return "Card numbers have 12 to 19 digits.";
  if (!passesLuhn(n)) {
    return "That card number doesn't look right. Check it for typos.";
  }
  return null;
}

function expiryProblem(value: string, now: Date): string | null {
  if (value.trim() === "") return "Enter the expiry date.";
  if (parseExpiry(value) === null) return "Use the format MM/YY.";
  if (!isExpiryValid(value, now)) {
    return "That card has expired, or the date is too far ahead.";
  }
  return null;
}
export function createPaymentSchema(now: Date = new Date()) {
  return z
    .object({
      cardholder: trimmed(2, 100, "Name on card").regex(
        /^[^<>0-9]*$/,
        "Name on card can't contain numbers or < >.",
      ),
      cardNumber: z
        .string()
        .max(30, "Card number is too long.")
        .superRefine((v, ctx) => {
          const message = cardNumberProblem(v);
          if (message) ctx.addIssue({ code: "custom", message });
        }),
      expiry: z
        .string()
        .max(10, "Use the format MM/YY.")
        .superRefine((v, ctx) => {
          const message = expiryProblem(v, now);
          if (message) ctx.addIssue({ code: "custom", message });
        }),
      cvc: z
        .string()
        .max(6, "Use 3 or 4 digits.")
        .superRefine((v, ctx) => {
          if (v.trim() === "") {
            ctx.addIssue({
              code: "custom",
              message: "Enter the security code.",
            });
          } else if (!/^\d{3,4}$/.test(v.trim())) {
            ctx.addIssue({ code: "custom", message: "Use 3 or 4 digits." });
          }
        }),
    })
    .superRefine((value, ctx) => {
      if (!/^\d{3,4}$/.test(value.cvc.trim())) return;
      const wants = detectCardBrand(value.cardNumber) === "amex" ? 4 : 3;
      if (value.cvc.trim().length !== wants) {
        ctx.addIssue({
          code: "custom",
          path: ["cvc"],
          message: `This card's security code has ${wants} digits.`,
        });
      }
    });
}

export type PaymentInput = z.infer<ReturnType<typeof createPaymentSchema>>;

export const EMPTY_PAYMENT: PaymentInput = {
  cardholder: "",
  cardNumber: "",
  expiry: "",
  cvc: "",
};

/** `•••• •••• •••• 4242`-style label that never contains the full number. */
export function maskedCard(brand: CardBrand, last4: string): string {
  return `${CARD_BRAND_LABELS[brand]} ending in ${last4}`;
}

/* ------------------------------------------------------- request to the API */

const BOOK_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function createCheckoutRequestSchema(now: Date = new Date()) {
  return z
    .strictObject({
      items: z
        .array(
          z.strictObject({
            bookId: z.string().regex(BOOK_ID),
            quantity: z.number().int().min(1).max(10),
          }),
        )
        .min(1)
        .max(50),
      promoCode: z.string().max(32).nullable(),
      region: z.enum(SHIPPING_REGIONS),
      /** The total the shopper saw; the order is refused if it no longer matches. */
      expectedTotalCents: z.number().int().min(0).max(100_000_000),
      shipping: shippingSchema,
      payment: createPaymentSchema(now),
    })
    .superRefine((value, ctx) => {
      const ids = value.items.map((i) => i.bookId);
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: "Duplicate items.",
        });
      }
      if (regionForCountry(value.shipping.country) !== value.region) {
        ctx.addIssue({
          code: "custom",
          path: ["region"],
          message: "Shipping region doesn't match the destination country.",
        });
      }
    });
}

export type CheckoutRequest = z.infer<
  ReturnType<typeof createCheckoutRequestSchema>
>;
