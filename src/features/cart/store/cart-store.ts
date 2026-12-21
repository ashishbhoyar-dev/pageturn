import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type PersistStorage,
} from "zustand/middleware";
import {
  EMPTY_PERSISTED_CART,
  addLine,
  countItems,
  parsePersistedCart,
  removeLine,
  setLineQuantity,
  validatePromoCode,
  type AddResult,
  type CartLine,
  type PersistedCart,
  type PromoResult,
  type ShippingRegion,
} from "../lib/cart-logic";

/** Same key as the first (hand-rolled) cart, so existing carts carry over. */
export const CART_STORAGE_KEY = "pageturn.cart.v1";
/** v1 stored a bare array of lines; v2 stores `{ lines, promoCode, region }`. */
export const CART_STORAGE_VERSION = 2;

export interface CartState extends PersistedCart {
  /** False until the saved cart has been read (it is read after hydration). */
  hydrated: boolean;
  addItem: (
    book: { id: string; stock: number },
    quantity?: number,
  ) => AddResult;
  setQuantity: (bookId: string, quantity: number, max?: number) => void;
  removeItem: (bookId: string) => void;
  clear: () => void;
  applyPromo: (code: string) => PromoResult;
  removePromo: () => void;
  setRegion: (region: ShippingRegion) => void;
}

type PersistedValue = { state: PersistedCart; version: number };

/**
 * localStorage wrapper that never throws: storage can be blocked, full, or
 * hold anything (it is user-editable), and none of that may break the page.
 * A bare array (the v1 format) is wrapped so `migrate` can upgrade it.
 */
export function createSafeCartStorage(
  getStorage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">,
): PersistStorage<PersistedCart> {
  const json = createJSONStorage<PersistedCart>(getStorage);
  return {
    getItem: (name) => {
      try {
        const value = json?.getItem(name) as unknown;
        if (value === null || value === undefined) return null;
        if (Array.isArray(value)) {
          return {
            state: { ...EMPTY_PERSISTED_CART, lines: value },
            version: 1,
          };
        }
        return value as PersistedValue;
      } catch {
        return null; // Unreadable or invalid JSON: start with an empty cart.
      }
    },
    setItem: (name, value) => {
      try {
        void json?.setItem(name, value);
      } catch {
        // Quota exceeded or storage blocked: the in-memory cart still works.
      }
    },
    removeItem: (name) => {
      try {
        void json?.removeItem(name);
      } catch {
        // Nothing to clean up.
      }
    },
  };
}

/**
 * A cart store. A factory so tests can give it their own storage; the app
 * uses the `useCartStore` singleton below.
 *
 * Hydration is manual (`skipHydration`): the saved cart is read in an effect
 * (see `CartSync`) so the first client render matches the server HTML.
 */
export function createCartStore(
  getStorage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">,
) {
  return create<CartState>()(
    persist(
      (set, get) => ({
        ...EMPTY_PERSISTED_CART,
        hydrated: false,

        addItem: (book, quantity = 1) => {
          const { lines, result } = addLine(get().lines, book, quantity);
          if (lines !== get().lines) set({ lines: lines as CartLine[] });
          return result;
        },

        setQuantity: (bookId, quantity, max) => {
          const lines = setLineQuantity(get().lines, bookId, quantity, max);
          if (lines !== get().lines) set({ lines: lines as CartLine[] });
        },

        removeItem: (bookId) => {
          const lines = removeLine(get().lines, bookId);
          if (lines !== get().lines) set({ lines: lines as CartLine[] });
        },

        clear: () => set({ lines: [], promoCode: null }),

        applyPromo: (code) => {
          const result = validatePromoCode(code);
          if (result.ok) set({ promoCode: result.promo.code });
          return result;
        },

        removePromo: () => set({ promoCode: null }),

        setRegion: (region) => set({ region }),
      }),
      {
        name: CART_STORAGE_KEY,
        version: CART_STORAGE_VERSION,
        storage: createSafeCartStorage(getStorage),
        skipHydration: true,
        partialize: ({ lines, promoCode, region }) => ({
          lines,
          promoCode,
          region,
        }),
        // v1 (bare lines) and v2 share one shape after sanitising.
        migrate: (persisted) => parsePersistedCart(persisted),
        // Everything read from storage is untrusted: validate it all.
        merge: (persisted, current) => ({
          ...current,
          ...parsePersistedCart(persisted),
        }),
      },
    ),
  );
}

function browserStorage(): Storage {
  // Throws on the server (no window) or when storage is blocked; the safe
  // wrapper then treats the cart as unpersisted.
  return window.localStorage;
}

export const useCartStore = createCartStore(browserStorage);

/** Reads the saved cart. Safe to call repeatedly (e.g. on cross-tab changes). */
export async function hydrateCart(
  store: ReturnType<typeof createCartStore> = useCartStore,
): Promise<void> {
  await store.persist.rehydrate();
  store.setState({ hydrated: true });
}

export const selectItemCount = (state: CartState) => countItems(state.lines);
