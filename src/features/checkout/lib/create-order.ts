import {
  computeTotals,
  findPromo,
  resolveLines,
  type BookLookup,
  type CartBook,
} from "@/features/cart/logic";
import { parseOrder, type Order } from "@/features/orders/schema";
import { secureHex, secureUuid } from "@/lib/secure-id";
import {
  detectCardBrand,
  digitsOnly,
  type CheckoutRequest,
} from "./checkout-schema";

/**
 * Turns a validated checkout request into an order. Runs on the server only.
 *
 * Nothing the browser says about money is trusted: prices, stock, the promo
 * and shipping are all recomputed here from the catalog. The total the
 * shopper saw (`expectedTotalCents`) is only used to detect that something
 * changed since then, in which case the order is refused so they can review
 * the new total.
 *
 * PAYMENT IS A MOCK: there is no payment provider. Two documented test
 * numbers simulate failures; every other valid card "succeeds". The card
 * number and CVC are read here only to pick the outcome and to keep the
 * brand and last four digits; they are never stored, returned or logged.
 */

export const DECLINED_TEST_CARD = "4000000000000002";
export const INSUFFICIENT_FUNDS_TEST_CARD = "4000000000009995";

export type CreateOrderFailure =
  | { ok: false; code: "promo-invalid" }
  | { ok: false; code: "unavailable"; bookIds: string[] }
  | { ok: false; code: "price-changed"; currentTotalCents: number }
  | { ok: false; code: "card-declined" | "insufficient-funds" };

export type CreateOrderResult = { ok: true; order: Order } | CreateOrderFailure;

export interface CreateOrderDeps {
  getBook: (id: string) => CartBook | undefined;
  now?: () => Date;
  newId?: () => string;
  newNumber?: () => string;
}

export function createOrder(
  request: CheckoutRequest,
  deps: CreateOrderDeps,
): CreateOrderResult {
  const now = deps.now?.() ?? new Date();

  // Promo: a code that isn't recognised is an error, not a silent no-discount.
  if (request.promoCode !== null && !findPromo(request.promoCode)) {
    return { ok: false, code: "promo-invalid" };
  }

  const lookup = (id: string): BookLookup => {
    const book = deps.getBook(id);
    return book ? { status: "ok", book } : { status: "missing" };
  };
  const lines = resolveLines(request.items, lookup);

  // Every requested unit must be available: don't quietly sell fewer.
  const unavailable = lines
    .filter((l) => l.status !== "ok" || l.effectiveQuantity < l.quantity)
    .map((l) => l.bookId);
  if (unavailable.length > 0) {
    return { ok: false, code: "unavailable", bookIds: unavailable };
  }

  const totals = computeTotals({
    lines,
    promoCode: request.promoCode,
    region: request.region,
  });
  if (totals.totalCents !== request.expectedTotalCents) {
    return {
      ok: false,
      code: "price-changed",
      currentTotalCents: totals.totalCents,
    };
  }

  // Mock payment outcome. Only the brand and last four digits survive.
  const digits = digitsOnly(request.payment.cardNumber);
  if (digits === DECLINED_TEST_CARD) {
    return { ok: false, code: "card-declined" };
  }
  if (digits === INSUFFICIENT_FUNDS_TEST_CARD) {
    return { ok: false, code: "insufficient-funds" };
  }

  const { shipping } = request;
  const candidate = {
    id: deps.newId?.() ?? secureUuid(),
    number: deps.newNumber?.() ?? `PT-${secureHex(8).toUpperCase()}`,
    createdAt: now.toISOString(),
    status: "confirmed",
    lines: lines.map((l) => ({
      bookId: l.bookId,
      title: l.book!.title,
      author: l.book!.author,
      format: l.book!.format,
      coverUrl: l.book!.coverUrl,
      quantity: l.effectiveQuantity,
      unitCents: l.unitCents,
      lineCents: l.lineCents,
    })),
    region: request.region,
    promoCode:
      totals.promo.status === "applied" ? totals.promo.promo.code : null,
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    shippingCents: totals.shipping.cents,
    totalCents: totals.totalCents,
    shipping: {
      fullName: shipping.fullName,
      email: shipping.email,
      phone: shipping.phone,
      line1: shipping.line1,
      line2: shipping.line2,
      city: shipping.city,
      state: shipping.state,
      postalCode: shipping.postalCode,
      country: shipping.country,
      note: shipping.note,
    },
    payment: {
      brand: detectCardBrand(digits),
      last4: digits.slice(-4),
      cardholder: request.payment.cardholder,
    },
  };

  // Belt and braces: the stored shape must satisfy the order schema.
  const order = parseOrder(candidate);
  if (!order) throw new Error("Order did not match the order schema");
  return { ok: true, order };
}
