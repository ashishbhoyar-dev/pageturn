"use client";

import { useEffect } from "react";
import {
  WISHLIST_STORAGE_KEY,
  hydrateWishlist,
  useWishlistStore,
} from "../store/wishlist-store";

/** Loads the saved wishlist after mount and follows changes from other tabs. */
export function WishlistSync() {
  useEffect(() => {
    void hydrateWishlist();

    function onStorage(event: StorageEvent) {
      if (event.key === WISHLIST_STORAGE_KEY || event.key === null) {
        void useWishlistStore.persist.rehydrate();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
