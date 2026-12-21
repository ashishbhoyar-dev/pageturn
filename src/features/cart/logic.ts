// Pure cart rules (no React, no storage). Safe to import from server code such
// as route handlers; the main index also exports client components.
export {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  MAX_PROMO_LENGTH,
  SHIPPING_RATES,
  SHIPPING_REGIONS,
  computeTotals,
  findPromo,
  isShippingRegion,
  resolveLines,
} from "./lib/cart-logic";
export type {
  BookLookup,
  CartBook,
  CartLine,
  CartTotals,
  ResolvedLine,
  ShippingRegion,
} from "./lib/cart-logic";
