import { z } from "zod";

export const CART_STORAGE_KEY = "pageturn.cart.v1";
export const MAX_LINE_QUANTITY = 10;

export interface CartItem {
  bookId: string;
  quantity: number;
}

export type AddToCartResult = "added" | "limit" | "out-of-stock";

/** localStorage is user-controlled, so persisted data is validated on load. */
const persistedCartSchema = z
  .array(
    z.object({
      bookId: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  )
  .max(200);

let items: readonly CartItem[] = [];
let count = 0;
let loaded = false;
let storageListenerAttached = false;
const listeners = new Set<() => void>();

function recompute() {
  count = items.reduce((sum, item) => sum + item.quantity, 0);
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    const parsed = persistedCartSchema.safeParse(raw ? JSON.parse(raw) : []);
    items = parsed.success ? parsed.data : [];
  } catch {
    items = []; // Unreadable storage or invalid JSON: start with an empty cart.
  }
  recompute();
}

function persist() {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage may be full or blocked; the in-memory cart still works.
  }
}

function emit() {
  recompute();
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key !== CART_STORAGE_KEY && event.key !== null) return;
  loaded = false; // Another tab changed the cart: reload and notify.
  load();
  emit();
}

export function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  if (!storageListenerAttached) {
    window.addEventListener("storage", onStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListenerAttached) {
      window.removeEventListener("storage", onStorage);
      storageListenerAttached = false;
    }
  };
}

export function getCount() {
  load();
  return count;
}

export function getServerCount() {
  return 0;
}

/**
 * Adds `quantity` units of a book (default 1). A line is capped at
 * `MAX_LINE_QUANTITY` and at the book's stock; the result is "limit" when
 * nothing could be added.
 */
export function addToCart(
  book: { id: string; stock: number },
  quantity = 1,
): AddToCartResult {
  load();
  if (book.stock <= 0) return "out-of-stock";

  const cap = Math.min(MAX_LINE_QUANTITY, book.stock);
  const existing = items.find((item) => item.bookId === book.id);
  const current = existing?.quantity ?? 0;
  const next = Math.min(cap, current + Math.max(1, Math.floor(quantity)));
  if (next <= current) return "limit";

  items = existing
    ? items.map((item) =>
        item.bookId === book.id ? { ...item, quantity: next } : item,
      )
    : [...items, { bookId: book.id, quantity: next }];

  persist();
  emit();
  return "added";
}
