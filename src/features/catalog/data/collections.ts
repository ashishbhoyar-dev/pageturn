import type { Collection } from "../types/book-query";

/**
 * Curated book ids per collection, in display order. The `Book` model has no
 * "featured" / "new" / "bestseller" flags, so editorial grouping lives here.
 */
export const collectionIds: Record<Collection, readonly string[]> = {
  featured: ["bk-015", "bk-003", "bk-016", "bk-026"],
  "new-arrivals": ["bk-012", "bk-017", "bk-022", "bk-032"],
  bestsellers: ["bk-011", "bk-021", "bk-009", "bk-039"],
};
