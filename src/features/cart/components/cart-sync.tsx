"use client";

import { useEffect } from "react";
import {
  CART_STORAGE_KEY,
  hydrateCart,
  useCartStore,
} from "../store/cart-store";

/**
 * Loads the saved cart after mount (so the first client render matches the
 * server HTML) and follows changes made in other tabs. Renders nothing.
 */
export function CartSync() {
  useEffect(() => {
    void hydrateCart();

    function onStorage(event: StorageEvent) {
      // `key === null` means storage was cleared.
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        void useCartStore.persist.rehydrate();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
