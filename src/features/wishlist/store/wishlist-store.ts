import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  browserStorage,
  createSafeStorage,
  type StorageLike,
} from "@/lib/safe-storage";
import {
  sanitizeWishlist,
  toggleWishlist,
  type ToggleResult,
} from "../lib/wishlist-logic";

/**
 * Books saved by this shopper. There is no backend, so the list lives in
 * localStorage on this device. Everything read back is untrusted and validated.
 */

export const WISHLIST_STORAGE_KEY = "pageturn.wishlist.v1";

export interface WishlistState {
  /** Saved book ids, newest first. */
  ids: string[];
  /** False until the saved list has been read (done after hydration). */
  hydrated: boolean;
  toggle: (id: string) => ToggleResult;
  remove: (id: string) => void;
}

export function createWishlistStore(getStorage: () => StorageLike) {
  return create<WishlistState>()(
    persist(
      (set, get) => ({
        ids: [],
        hydrated: false,
        toggle: (id) => {
          const { ids, result } = toggleWishlist(get().ids, id);
          if (result !== "full") set({ ids: [...ids] });
          return result;
        },
        remove: (id) => set({ ids: get().ids.filter((x) => x !== id) }),
      }),
      {
        name: WISHLIST_STORAGE_KEY,
        version: 1,
        storage: createSafeStorage<{ ids: string[] }>(getStorage),
        skipHydration: true,
        partialize: ({ ids }) => ({ ids }),
        merge: (persisted, current) => ({
          ...current,
          ids: sanitizeWishlist((persisted as { ids?: unknown })?.ids),
        }),
      },
    ),
  );
}

export const useWishlistStore = createWishlistStore(browserStorage);

/** Reads the saved wishlist. Safe to call repeatedly (e.g. on cross-tab changes). */
export async function hydrateWishlist(
  store: ReturnType<typeof createWishlistStore> = useWishlistStore,
): Promise<void> {
  await store.persist.rehydrate();
  store.setState({ hydrated: true });
}
