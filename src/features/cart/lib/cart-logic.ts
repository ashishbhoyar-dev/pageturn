import { z } from "zod";

/**
 * Pure cart rules: no React, no storage, no network. Everything is unit-tested
 * (`cart-logic.test.ts`). Money is handled in integer cents so totals never
 * pick up floating-point drift.
 */

export const MAX_LINE_QUANTITY = 10;
export const MAX_CART_LINES = 50;
export const MAX_PROMO_LENGTH = 32;

/* ------------------------------------------------------------------ lines */

export interface CartLine {
  bookId: string;
  quantity: number;
}

export type AddResult = "added" | "limit" | "out-of-stock" | "cart-full";

/** Ids end up in URLs and storage, so only accept a conservative charset. */
const BOOK_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Most units of a book that can be in a cart: the line cap, or the stock. */
export function maxQuantityFor(stock: number): number {
  if (!Number.isFinite(stock)) return 0;
  return Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.floor(stock)));
}

/** Whole number from 1 to `max`; anything unusable (NaN, 0, negative) becomes 1. */
export function clampQuantity(
  quantity: number,
  max: number = MAX_LINE_QUANTITY,
): number {
  const n = Math.floor(quantity);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, Math.max(1, max));
}

export function addLine(
  lines: readonly CartLine[],
  book: { id: string; stock: number },
  quantity = 1,
): { lines: readonly CartLine[]; result: AddResult } {
  const cap = maxQuantityFor(book.stock);
  if (cap === 0) return { lines, result: "out-of-stock" };

  const existing = lines.find((line) => line.bookId === book.id);
  if (!existing && lines.length >= MAX_CART_LINES) {
    return { lines, result: "cart-full" };
  }

  const current = existing?.quantity ?? 0;
  const next = Math.min(cap, current + clampQuantity(quantity));
  if (next <= current) return { lines, result: "limit" };

  return {
    result: "added",
    lines: existing
      ? lines.map((line) =>
          line.bookId === book.id ? { ...line, quantity: next } : line,
        )
      : [...lines, { bookId: book.id, quantity: next }],
  };
}

/** Sets a line's quantity (clamped to 1..max). Unknown ids are ignored. */
export function setLineQuantity(
  lines: readonly CartLine[],
  bookId: string,
  quantity: number,
  max: number = MAX_LINE_QUANTITY,
): readonly CartLine[] {
  const existing = lines.find((line) => line.bookId === bookId);
  if (!existing) return lines;
  const next = clampQuantity(quantity, Math.min(max, MAX_LINE_QUANTITY));
  if (next === existing.quantity) return lines;
  return lines.map((line) =>
    line.bookId === bookId ? { ...line, quantity: next } : line,
  );
}

export function removeLine(
  lines: readonly CartLine[],
  bookId: string,
): readonly CartLine[] {
  return lines.some((line) => line.bookId === bookId)
    ? lines.filter((line) => line.bookId !== bookId)
    : lines;
}

export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * Cleans untrusted data (localStorage can hold anything): drops malformed
 * entries and duplicates, caps quantities and the number of lines.
 */
export function sanitizeLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const item of raw) {
    if (lines.length >= MAX_CART_LINES) break;
    if (typeof item !== "object" || item === null) continue;
    const { bookId, quantity } = item as Record<string, unknown>;
    if (typeof bookId !== "string" || !BOOK_ID.test(bookId)) continue;
    if (typeof quantity !== "number" || !Number.isInteger(quantity)) continue;
    if (quantity < 1 || seen.has(bookId)) continue;
    seen.add(bookId);
    lines.push({ bookId, quantity: Math.min(quantity, MAX_LINE_QUANTITY) });
  }
  return lines;
}

/* ------------------------------------------------------------------ money */

export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/* ------------------------------------------------------------------ promo */

export type Promo = {
  code: string;
  /** Shown next to the applied code. */
  description: string;
  /** Subtotal (cents) needed before the code takes effect. */
  minSubtotalCents?: number;
} & (
  | { kind: "percent"; percent: number }
  | { kind: "fixed"; amountCents: number }
  | { kind: "free-shipping" }
);

/**
 * Demo promo codes. There is no promotions service yet, so these are checked
 * on the client for display only; the order total must be recomputed and the
 * code re-validated on the server at checkout.
 */
const PROMOS: ReadonlyMap<string, Promo> = new Map<string, Promo>([
  [
    "WELCOME10",
    { code: "WELCOME10", kind: "percent", percent: 10, description: "10% off" },
  ],
  [
    "SAVE5",
    {
      code: "SAVE5",
      kind: "fixed",
      amountCents: 500,
      minSubtotalCents: 2500,
      description: "$5.00 off orders of $25.00 or more",
    },
  ],
  [
    "FREESHIP",
    { code: "FREESHIP", kind: "free-shipping", description: "Free shipping" },
  ],
]);

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase();
}

/** Looks a code up; `undefined` for anything unknown or malformed. */
export function findPromo(raw: string): Promo | undefined {
  const code = normalizePromoCode(raw);
  if (code.length === 0 || code.length > MAX_PROMO_LENGTH) return undefined;
  if (!/^[A-Z0-9_-]+$/.test(code)) return undefined;
  return PROMOS.get(code);
}

export type PromoResult =
  { ok: true; promo: Promo } | { ok: false; reason: "empty" | "invalid" };

export function validatePromoCode(raw: string): PromoResult {
  if (normalizePromoCode(raw) === "") return { ok: false, reason: "empty" };
  const promo = findPromo(raw);
  return promo ? { ok: true, promo } : { ok: false, reason: "invalid" };
}

/* --------------------------------------------------------------- shipping */

export const SHIPPING_REGIONS = ["us", "ca", "intl"] as const;
export type ShippingRegion = (typeof SHIPPING_REGIONS)[number];
export const DEFAULT_REGION: ShippingRegion = "us";

export interface ShippingRate {
  label: string;
  /** Flat rate for physical items, in cents. */
  rateCents: number;
  eta: string;
  /** Subtotal (after discounts) that ships free; `null` when never free. */
  freeOverCents: number | null;
}

export const SHIPPING_RATES: Record<ShippingRegion, ShippingRate> = {
  us: {
    label: "United States",
    rateCents: 499,
    eta: "3 to 5 business days",
    freeOverCents: 3500,
  },
  ca: {
    label: "Canada",
    rateCents: 999,
    eta: "5 to 8 business days",
    freeOverCents: 7500,
  },
  intl: {
    label: "Rest of world",
    rateCents: 1999,
    eta: "7 to 14 business days",
    freeOverCents: null,
  },
};

export function isShippingRegion(value: unknown): value is ShippingRegion {
  return (
    typeof value === "string" &&
    (SHIPPING_REGIONS as readonly string[]).includes(value)
  );
}

/* ------------------------------------------------------------- persistence */

export interface PersistedCart {
  lines: CartLine[];
  promoCode: string | null;
  region: ShippingRegion;
}

export const EMPTY_PERSISTED_CART: PersistedCart = {
  lines: [],
  promoCode: null,
  region: DEFAULT_REGION,
};

const persistedShape = z.object({
  lines: z.unknown(),
  promoCode: z.unknown(),
  region: z.unknown(),
});

/** Validates stored cart data field by field, so one bad field doesn't lose the rest. */
export function parsePersistedCart(raw: unknown): PersistedCart {
  const parsed = persistedShape.safeParse(raw);
  if (!parsed.success) return { ...EMPTY_PERSISTED_CART };
  const { lines, promoCode, region } = parsed.data;
  const promo =
    typeof promoCode === "string" ? findPromo(promoCode) : undefined;
  return {
    lines: sanitizeLines(lines),
    promoCode: promo ? promo.code : null,
    region: isShippingRegion(region) ? region : DEFAULT_REGION,
  };
}

/* ----------------------------------------------- resolving lines to books */

/** The parts of a catalog book the cart needs (a `Book` satisfies this). */
export interface CartBook {
  id: string;
  title: string;
  author: string;
  /** Dollars. */
  price: number;
  format: "hardcover" | "paperback" | "ebook" | "audiobook";
  stock: number;
  coverUrl: string;
}

export type BookLookup =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ok"; book: CartBook };

export type ResolvedLine = {
  bookId: string;
  /** Quantity stored in the cart. */
  quantity: number;
  /** Quantity actually counted: the stored one, limited by current stock. */
  effectiveQuantity: number;
  /** Most the shopper can choose for this line. */
  maxQuantity: number;
  unitCents: number;
  lineCents: number;
  book?: CartBook;
  /** True when stock dropped below the stored quantity. */
  adjusted: boolean;
  status: "ok" | "out-of-stock" | "unavailable" | "loading" | "error";
};

const DIGITAL: ReadonlySet<string> = new Set(["ebook", "audiobook"]);

export function resolveLines(
  lines: readonly CartLine[],
  lookup: (bookId: string) => BookLookup,
): ResolvedLine[] {
  return lines.map((line): ResolvedLine => {
    const base = {
      bookId: line.bookId,
      quantity: line.quantity,
      effectiveQuantity: 0,
      maxQuantity: 0,
      unitCents: 0,
      lineCents: 0,
      adjusted: false,
    };
    const found = lookup(line.bookId);
    if (found.status === "loading") return { ...base, status: "loading" };
    if (found.status === "error") return { ...base, status: "error" };
    if (found.status === "missing") return { ...base, status: "unavailable" };

    const { book } = found;
    const maxQuantity = maxQuantityFor(book.stock);
    const unitCents = toCents(book.price);
    if (maxQuantity === 0) {
      return { ...base, book, unitCents, status: "out-of-stock" };
    }
    const effectiveQuantity = Math.min(line.quantity, maxQuantity);
    return {
      ...base,
      book,
      unitCents,
      maxQuantity,
      effectiveQuantity,
      lineCents: unitCents * effectiveQuantity,
      adjusted: effectiveQuantity < line.quantity,
      status: "ok",
    };
  });
}

/* ----------------------------------------------------------------- totals */

export type TotalsPromo =
  | { status: "none" }
  | { status: "applied"; promo: Promo }
  | { status: "min-subtotal"; promo: Promo; minSubtotalCents: number };

export type TotalsShipping =
  | { kind: "not-needed"; cents: 0 }
  | { kind: "promo"; cents: 0 }
  | { kind: "free"; cents: 0 }
  | { kind: "flat"; cents: number; amountToFreeCents: number | null };

export interface CartTotals {
  /** Units in lines that are purchasable right now. */
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  promo: TotalsPromo;
  shipping: TotalsShipping;
  /** Taxes are not included; they are calculated at checkout. */
  totalCents: number;
}

/** Discount in cents for a promo; never more than the subtotal, never negative. */
export function discountFor(promo: Promo, subtotalCents: number): number {
  let discount = 0;
  if (promo.kind === "percent") {
    discount = Math.round((subtotalCents * promo.percent) / 100);
  } else if (promo.kind === "fixed") {
    discount = promo.amountCents;
  }
  return Math.max(0, Math.min(discount, subtotalCents));
}

export function computeTotals(input: {
  lines: readonly ResolvedLine[];
  promoCode: string | null;
  region: ShippingRegion;
}): CartTotals {
  const buyable = input.lines.filter((line) => line.status === "ok");
  const itemCount = buyable.reduce((sum, l) => sum + l.effectiveQuantity, 0);
  const subtotalCents = buyable.reduce((sum, l) => sum + l.lineCents, 0);

  const found = input.promoCode ? findPromo(input.promoCode) : undefined;
  let promo: TotalsPromo = { status: "none" };
  let discountCents = 0;
  if (found) {
    const min = found.minSubtotalCents ?? 0;
    if (subtotalCents < min) {
      promo = { status: "min-subtotal", promo: found, minSubtotalCents: min };
    } else {
      promo = { status: "applied", promo: found };
      discountCents = discountFor(found, subtotalCents);
    }
  }

  const discounted = subtotalCents - discountCents;
  const needsShipping = buyable.some(
    (l) => l.book && !DIGITAL.has(l.book.format),
  );
  const rate = SHIPPING_RATES[input.region];

  let shipping: TotalsShipping;
  if (!needsShipping) {
    shipping = { kind: "not-needed", cents: 0 };
  } else if (
    promo.status === "applied" &&
    promo.promo.kind === "free-shipping"
  ) {
    shipping = { kind: "promo", cents: 0 };
  } else if (rate.freeOverCents !== null && discounted >= rate.freeOverCents) {
    shipping = { kind: "free", cents: 0 };
  } else {
    shipping = {
      kind: "flat",
      cents: rate.rateCents,
      amountToFreeCents:
        rate.freeOverCents === null ? null : rate.freeOverCents - discounted,
    };
  }

  return {
    itemCount,
    subtotalCents,
    discountCents,
    promo,
    shipping,
    totalCents: discounted + shipping.cents,
  };
}
