/**
 * Pure wishlist rules (no React, no storage). The wishlist is a list of book
 * ids, newest first. Prices, titles and stock are never saved: they come from
 * the catalog when the wishlist is shown.
 */

export const MAX_WISHLIST_ITEMS = 100;

const BOOK_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Keeps valid, unique book ids in order and caps the list. Storage is
 * user-editable, so anything read back goes through here.
 */
export function sanitizeWishlist(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || !BOOK_ID.test(item) || seen.has(item)) {
      continue;
    }
    seen.add(item);
    ids.push(item);
    if (ids.length === MAX_WISHLIST_ITEMS) break;
  }
  return ids;
}

export type ToggleResult = "added" | "removed" | "full";

/** Adds the id (newest first) or removes it if already saved. */
export function toggleWishlist(
  ids: readonly string[],
  id: string,
): { ids: readonly string[]; result: ToggleResult } {
  if (ids.includes(id)) {
    return { ids: ids.filter((x) => x !== id), result: "removed" };
  }
  if (ids.length >= MAX_WISHLIST_ITEMS) return { ids, result: "full" };
  return { ids: [id, ...ids], result: "added" };
}
