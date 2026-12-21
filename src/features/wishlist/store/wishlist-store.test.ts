import { describe, expect, it } from "vitest";
import type { StorageLike } from "@/lib/safe-storage";
import {
  WISHLIST_STORAGE_KEY,
  createWishlistStore,
  hydrateWishlist,
} from "./wishlist-store";

/** In-memory Storage double; `data` is exposed so tests can inspect/seed it. */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  };
  return { data, storage };
}

function setup(initial?: Record<string, string>) {
  const mem = memoryStorage(initial);
  return { ...mem, store: createWishlistStore(() => mem.storage) };
}

const saved = (data: Map<string, string>) =>
  JSON.parse(data.get(WISHLIST_STORAGE_KEY) ?? "null");

describe("wishlist store", () => {
  it("starts empty and not hydrated", () => {
    const { store } = setup();
    expect(store.getState()).toMatchObject({ ids: [], hydrated: false });
  });

  it("toggles books on and off and saves them", () => {
    const { store, data } = setup();
    expect(store.getState().toggle("bk-001")).toBe("added");
    expect(store.getState().toggle("bk-002")).toBe("added");
    expect(store.getState().ids).toEqual(["bk-002", "bk-001"]);
    expect(saved(data).state.ids).toEqual(["bk-002", "bk-001"]);

    expect(store.getState().toggle("bk-002")).toBe("removed");
    expect(store.getState().ids).toEqual(["bk-001"]);
  });

  it("removes a book", () => {
    const { store } = setup();
    store.getState().toggle("bk-001");
    store.getState().remove("bk-001");
    expect(store.getState().ids).toEqual([]);
  });

  it("loads the saved list on hydrate", async () => {
    const { store } = setup({
      [WISHLIST_STORAGE_KEY]: JSON.stringify({
        state: { ids: ["bk-009", "bk-004"] },
        version: 1,
      }),
    });
    await hydrateWishlist(store);
    expect(store.getState()).toMatchObject({
      ids: ["bk-009", "bk-004"],
      hydrated: true,
    });
  });

  it("ignores tampered or corrupt storage", async () => {
    const tampered = setup({
      [WISHLIST_STORAGE_KEY]: JSON.stringify({
        state: { ids: ["bk-001", "<img onerror=x>", 42, "bk-001"] },
        version: 1,
      }),
    });
    await hydrateWishlist(tampered.store);
    expect(tampered.store.getState().ids).toEqual(["bk-001"]);

    const corrupt = setup({ [WISHLIST_STORAGE_KEY]: "{not json" });
    await hydrateWishlist(corrupt.store);
    expect(corrupt.store.getState()).toMatchObject({
      ids: [],
      hydrated: true,
    });
  });
});
