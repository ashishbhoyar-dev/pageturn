import { describe, expect, it, vi } from "vitest";
import {
  CART_STORAGE_KEY,
  createCartStore,
  hydrateCart,
  selectItemCount,
} from "./cart-store";

type Backing = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** In-memory Storage double; `data` is exposed so tests can inspect/seed it. */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: Backing = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  };
  return { data, storage };
}

function setup(initial?: Record<string, string>) {
  const mem = memoryStorage(initial);
  const store = createCartStore(() => mem.storage);
  return { ...mem, store };
}

const saved = (data: Map<string, string>) =>
  JSON.parse(data.get(CART_STORAGE_KEY) ?? "null");

describe("cart store: actions", () => {
  it("starts empty and not hydrated", () => {
    const { store } = setup();
    expect(store.getState()).toMatchObject({
      lines: [],
      promoCode: null,
      region: "us",
      hydrated: false,
    });
  });

  it("adds, updates and removes items", () => {
    const { store } = setup();
    const book = { id: "bk-001", stock: 20 };
    expect(store.getState().addItem(book, 2)).toBe("added");
    expect(store.getState().addItem(book)).toBe("added");
    expect(store.getState().lines).toEqual([{ bookId: "bk-001", quantity: 3 }]);

    store.getState().setQuantity("bk-001", 7);
    expect(selectItemCount(store.getState())).toBe(7);

    store.getState().removeItem("bk-001");
    expect(store.getState().lines).toEqual([]);
  });

  it("reports limit and out-of-stock without changing the cart", () => {
    const { store } = setup();
    expect(store.getState().addItem({ id: "x", stock: 0 })).toBe(
      "out-of-stock",
    );
    store.getState().addItem({ id: "y", stock: 2 }, 5);
    expect(store.getState().lines[0].quantity).toBe(2);
    const before = store.getState().lines;
    expect(store.getState().addItem({ id: "y", stock: 2 })).toBe("limit");
    expect(store.getState().lines).toBe(before);
  });

  it("applies a valid promo code and rejects an invalid one", () => {
    const { store } = setup();
    expect(store.getState().applyPromo(" welcome10 ")).toMatchObject({
      ok: true,
    });
    expect(store.getState().promoCode).toBe("WELCOME10");

    expect(store.getState().applyPromo("nonsense")).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(store.getState().promoCode).toBe("WELCOME10"); // unchanged

    store.getState().removePromo();
    expect(store.getState().promoCode).toBeNull();
  });

  it("clear() empties lines and the promo but keeps the region", () => {
    const { store } = setup();
    store.getState().addItem({ id: "a", stock: 5 });
    store.getState().applyPromo("SAVE5");
    store.getState().setRegion("ca");
    store.getState().clear();
    expect(store.getState()).toMatchObject({
      lines: [],
      promoCode: null,
      region: "ca",
    });
  });
});

describe("cart store: persistence", () => {
  it("writes versioned state to storage after a change", () => {
    const { store, data } = setup();
    store.getState().addItem({ id: "bk-001", stock: 9 }, 2);
    store.getState().applyPromo("FREESHIP");
    store.getState().setRegion("intl");
    expect(saved(data)).toEqual({
      state: {
        lines: [{ bookId: "bk-001", quantity: 2 }],
        promoCode: "FREESHIP",
        region: "intl",
      },
      version: 2,
    });
  });

  it("does not persist functions or the hydrated flag", () => {
    const { store, data } = setup();
    store.getState().addItem({ id: "a", stock: 3 });
    const { state } = saved(data);
    expect(Object.keys(state).sort()).toEqual(["lines", "promoCode", "region"]);
  });

  it("restores a saved cart on hydrate and marks the store hydrated", async () => {
    const seed = {
      state: {
        lines: [{ bookId: "bk-005", quantity: 4 }],
        promoCode: "SAVE5",
        region: "ca",
      },
      version: 2,
    };
    const { store } = setup({ [CART_STORAGE_KEY]: JSON.stringify(seed) });
    expect(store.getState().lines).toEqual([]); // skipHydration: nothing yet
    await hydrateCart(store);
    expect(store.getState()).toMatchObject({
      lines: [{ bookId: "bk-005", quantity: 4 }],
      promoCode: "SAVE5",
      region: "ca",
      hydrated: true,
    });
  });

  it("a new store over the same storage sees what the first one saved", async () => {
    const mem = memoryStorage();
    const first = createCartStore(() => mem.storage);
    first.getState().addItem({ id: "bk-009", stock: 9 }, 3);

    const second = createCartStore(() => mem.storage);
    await hydrateCart(second);
    expect(second.getState().lines).toEqual([
      { bookId: "bk-009", quantity: 3 },
    ]);
  });

  it("hydrates an empty store from empty storage", async () => {
    const { store } = setup();
    await hydrateCart(store);
    expect(store.getState()).toMatchObject({ lines: [], hydrated: true });
  });

  it("follows changes made elsewhere when rehydrated (cross-tab)", async () => {
    const mem = memoryStorage();
    const store = createCartStore(() => mem.storage);
    await hydrateCart(store);
    expect(store.getState().lines).toEqual([]);

    mem.data.set(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: {
          lines: [{ bookId: "other-tab", quantity: 2 }],
          promoCode: null,
          region: "us",
        },
        version: 2,
      }),
    );
    await store.persist.rehydrate();
    expect(store.getState().lines).toEqual([
      { bookId: "other-tab", quantity: 2 },
    ]);
  });
});

describe("cart store: migration from the first (v1) format", () => {
  it("upgrades a bare array of lines", async () => {
    const v1 = JSON.stringify([
      { bookId: "bk-001", quantity: 2 },
      { bookId: "bk-002", quantity: 1 },
    ]);
    const { store, data } = setup({ [CART_STORAGE_KEY]: v1 });
    await hydrateCart(store);
    expect(store.getState().lines).toEqual([
      { bookId: "bk-001", quantity: 2 },
      { bookId: "bk-002", quantity: 1 },
    ]);
    expect(store.getState()).toMatchObject({ promoCode: null, region: "us" });
    // Re-saved in the new shape.
    expect(saved(data).version).toBe(2);
    expect(saved(data).state.lines).toHaveLength(2);
  });

  it("drops invalid entries while upgrading", async () => {
    const v1 = JSON.stringify([
      { bookId: "ok", quantity: 3 },
      { bookId: "<bad>", quantity: 1 },
      { bookId: "neg", quantity: -2 },
    ]);
    const { store } = setup({ [CART_STORAGE_KEY]: v1 });
    await hydrateCart(store);
    expect(store.getState().lines).toEqual([{ bookId: "ok", quantity: 3 }]);
  });
});

describe("cart store: hostile or broken storage", () => {
  const hostile: Record<string, string> = {
    "not json": "{{{",
    "empty string": "",
    "json null": "null",
    "a number": "42",
    "a string": '"hi"',
    "empty object": "{}",
    "wrong shape": JSON.stringify({ state: "nope", version: 2 }),
    "future version": JSON.stringify({ state: { lines: [] }, version: 99 }),
    "lines not array": JSON.stringify({
      state: { lines: { a: 1 }, promoCode: 7, region: [] },
      version: 2,
    }),
  };

  for (const [label, raw] of Object.entries(hostile)) {
    it(`falls back to an empty cart for ${label}`, async () => {
      const { store } = setup({ [CART_STORAGE_KEY]: raw });
      await expect(hydrateCart(store)).resolves.toBeUndefined();
      expect(store.getState()).toMatchObject({
        lines: [],
        promoCode: null,
        region: "us",
        hydrated: true,
      });
    });
  }

  it("keeps good fields when only some are bad", async () => {
    const raw = JSON.stringify({
      state: {
        lines: [
          { bookId: "good", quantity: 2 },
          { bookId: "x".repeat(200), quantity: 1 },
          { bookId: "huge", quantity: 1e9 },
        ],
        promoCode: "rm -rf /",
        region: "ca",
      },
      version: 2,
    });
    const { store } = setup({ [CART_STORAGE_KEY]: raw });
    await hydrateCart(store);
    expect(store.getState()).toMatchObject({
      lines: [
        { bookId: "good", quantity: 2 },
        { bookId: "huge", quantity: 10 },
      ],
      promoCode: null,
      region: "ca",
    });
  });

  it("ignores unknown extra keys", async () => {
    const raw = JSON.stringify({
      state: {
        lines: [],
        promoCode: null,
        region: "us",
        isAdmin: true,
        addItem: "x",
      },
      version: 2,
    });
    const { store } = setup({ [CART_STORAGE_KEY]: raw });
    await hydrateCart(store);
    expect(store.getState()).not.toHaveProperty("isAdmin");
    expect(typeof store.getState().addItem).toBe("function");
  });
});

describe("cart store: storage failures", () => {
  it("keeps working in memory when writes throw (quota / blocked)", () => {
    const store = createCartStore(() => ({
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
      removeItem: () => {},
    }));
    expect(() => store.getState().addItem({ id: "a", stock: 5 })).not.toThrow();
    expect(store.getState().lines).toEqual([{ bookId: "a", quantity: 1 }]);
  });

  it("does not throw when reads throw", async () => {
    const store = createCartStore(() => ({
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {},
      removeItem: () => {},
    }));
    await expect(hydrateCart(store)).resolves.toBeUndefined();
    expect(store.getState()).toMatchObject({ lines: [], hydrated: true });
  });

  it("works when storage itself is unavailable", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createCartStore(() => {
      throw new Error("no localStorage");
    });
    expect(() => store.getState().addItem({ id: "a", stock: 5 })).not.toThrow();
    expect(store.getState().lines).toHaveLength(1);
    await expect(hydrateCart(store)).resolves.toBeUndefined();
  });
});
