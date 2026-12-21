import { z } from "zod";

/**
 * What an order looks like. The server builds orders (see the checkout
 * feature), the browser keeps them in localStorage, and anything read back
 * from storage is untrusted, so it is validated with these schemas.
 *
 * Privacy: an order holds the shipping address and the card's brand and last
 * four digits. It never holds a full card number or CVC.
 */

export const CARD_BRANDS = [
  "visa",
  "mastercard",
  "amex",
  "discover",
  "card",
] as const;
export type CardBrand = (typeof CARD_BRANDS)[number];

export const MAX_STORED_ORDERS = 50;

const BOOK_ID = /^[A-Za-z0-9_-]{1,64}$/;
const cents = z.number().int().min(0).max(100_000_000);

export const orderLineSchema = z.object({
  bookId: z.string().regex(BOOK_ID),
  title: z.string().max(200),
  author: z.string().max(120),
  format: z.enum(["hardcover", "paperback", "ebook", "audiobook"]),
  coverUrl: z.string().max(300),
  quantity: z.number().int().min(1).max(10),
  unitCents: cents,
  lineCents: cents,
});

export const orderAddressSchema = z.object({
  fullName: z.string().max(100),
  email: z.string().max(254),
  phone: z.string().max(30),
  line1: z.string().max(120),
  line2: z.string().max(120),
  city: z.string().max(80),
  /** US state or Canadian province code; free text elsewhere. */
  state: z.string().max(80),
  postalCode: z.string().max(16),
  /** ISO 3166-1 alpha-2. */
  country: z.string().regex(/^[A-Z]{2}$/),
  note: z.string().max(300),
});

export const orderSchema = z.object({
  id: z.uuid(),
  /** Short, human-friendly reference, e.g. `PT-1A2B3C4D`. */
  number: z.string().regex(/^PT-[0-9A-F]{8}$/),
  createdAt: z.iso.datetime(),
  status: z.literal("confirmed"),
  lines: z.array(orderLineSchema).min(1).max(50),
  region: z.enum(["us", "ca", "intl"]),
  promoCode: z.string().max(32).nullable(),
  subtotalCents: cents,
  discountCents: cents,
  shippingCents: cents,
  totalCents: cents,
  shipping: orderAddressSchema,
  payment: z.object({
    brand: z.enum(CARD_BRANDS),
    last4: z.string().regex(/^\d{4}$/),
    cardholder: z.string().max(100),
  }),
});

export type OrderLine = z.infer<typeof orderLineSchema>;
export type OrderAddress = z.infer<typeof orderAddressSchema>;
export type Order = z.infer<typeof orderSchema>;

export function parseOrder(raw: unknown): Order | null {
  const parsed = orderSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Keeps the valid orders, drops the rest and duplicates, newest first, and
 * caps the list. One corrupt entry must not lose the others.
 */
export function sanitizeOrders(raw: unknown): Order[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const orders: Order[] = [];
  for (const item of raw) {
    const order = parseOrder(item);
    if (!order || seen.has(order.id)) continue;
    seen.add(order.id);
    orders.push(order);
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return orders.slice(0, MAX_STORED_ORDERS);
}

/** Adds an order to a list (replacing one with the same id), newest first, capped. */
export function withOrder(orders: readonly Order[], order: Order): Order[] {
  return sanitizeOrders([order, ...orders.filter((o) => o.id !== order.id)]);
}
