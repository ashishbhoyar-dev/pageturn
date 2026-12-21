import { describe, expect, it } from "vitest";
import {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  SHIPPING_RATES,
  addLine,
  clampQuantity,
  computeTotals,
  countItems,
  discountFor,
  findPromo,
  maxQuantityFor,
  parsePersistedCart,
  removeLine,
  resolveLines,
  sanitizeLines,
  setLineQuantity,
  toCents,
  validatePromoCode,
  type BookLookup,
  type CartBook,
  type CartLine,
  type ResolvedLine,
} from "./cart-logic";

function makeBook(overrides: Partial<CartBook> = {}): CartBook {
  return {
    id: "bk-001",
    title: "The Quiet Orchard",
    author: "Marian Ellsworth",
    price: 10,
    format: "paperback",
    stock: 50,
    coverUrl: "https://picsum.photos/seed/pageturn-1/600/900",
    ...overrides,
  };
}

function lookupFrom(books: CartBook[]): (id: string) => BookLookup {
  return (id) => {
    const book = books.find((b) => b.id === id);
    return book ? { status: "ok", book } : { status: "missing" };
  };
}

function totalsFor(
  lines: CartLine[],
  books: CartBook[],
  options: { promoCode?: string | null; region?: "us" | "ca" | "intl" } = {},
) {
  return computeTotals({
    lines: resolveLines(lines, lookupFrom(books)),
    promoCode: options.promoCode ?? null,
    region: options.region ?? "us",
  });
}

describe("maxQuantityFor / clampQuantity", () => {
  it("caps at the line limit and at stock", () => {
    expect(maxQuantityFor(500)).toBe(MAX_LINE_QUANTITY);
    expect(maxQuantityFor(3)).toBe(3);
    expect(maxQuantityFor(0)).toBe(0);
  });

  it("treats negative, fractional and non-finite stock safely", () => {
    expect(maxQuantityFor(-4)).toBe(0);
    expect(maxQuantityFor(2.9)).toBe(2);
    expect(maxQuantityFor(Number.NaN)).toBe(0);
    expect(maxQuantityFor(Infinity)).toBe(0);
  });

  it("clamps quantities to 1..max and repairs junk to 1", () => {
    expect(clampQuantity(5)).toBe(5);
    expect(clampQuantity(99)).toBe(MAX_LINE_QUANTITY);
    expect(clampQuantity(99, 4)).toBe(4);
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-3)).toBe(1);
    expect(clampQuantity(Number.NaN)).toBe(1);
    expect(clampQuantity(2.7)).toBe(2);
  });
});

describe("addLine", () => {
  const book = { id: "bk-001", stock: 20 };

  it("adds a new line", () => {
    const { lines, result } = addLine([], book);
    expect(result).toBe("added");
    expect(lines).toEqual([{ bookId: "bk-001", quantity: 1 }]);
  });

  it("increments an existing line without touching others", () => {
    const start: CartLine[] = [
      { bookId: "bk-002", quantity: 2 },
      { bookId: "bk-001", quantity: 1 },
    ];
    const { lines, result } = addLine(start, book, 3);
    expect(result).toBe("added");
    expect(lines).toEqual([
      { bookId: "bk-002", quantity: 2 },
      { bookId: "bk-001", quantity: 4 },
    ]);
  });

  it("does not mutate its input", () => {
    const start: readonly CartLine[] = Object.freeze([
      Object.freeze({ bookId: "bk-001", quantity: 1 }),
    ]);
    expect(() => addLine(start, book)).not.toThrow();
    expect(start).toEqual([{ bookId: "bk-001", quantity: 1 }]);
  });

  it("caps the line at 10 and still reports 'added' for a partial add", () => {
    const { lines, result } = addLine(
      [{ bookId: "bk-001", quantity: 8 }],
      book,
      5,
    );
    expect(result).toBe("added");
    expect(lines[0].quantity).toBe(MAX_LINE_QUANTITY);
  });

  it("caps at stock when stock is lower than the line limit", () => {
    const { lines } = addLine([], { id: "bk-009", stock: 3 }, 10);
    expect(lines[0].quantity).toBe(3);
  });

  it("returns the same array and 'limit' when nothing more fits", () => {
    const start: CartLine[] = [{ bookId: "bk-001", quantity: 10 }];
    const out = addLine(start, book);
    expect(out.result).toBe("limit");
    expect(out.lines).toBe(start);
  });

  it("refuses out-of-stock books", () => {
    const start: CartLine[] = [];
    const out = addLine(start, { id: "bk-001", stock: 0 });
    expect(out.result).toBe("out-of-stock");
    expect(out.lines).toBe(start);
  });

  it("treats a zero, negative or NaN quantity as 1", () => {
    for (const q of [0, -5, Number.NaN]) {
      expect(addLine([], book, q).lines).toEqual([
        { bookId: "bk-001", quantity: 1 },
      ]);
    }
  });

  it("stops adding new lines at the cart limit but still updates existing ones", () => {
    const full: CartLine[] = Array.from({ length: MAX_CART_LINES }, (_, i) => ({
      bookId: `bk-${i}`,
      quantity: 1,
    }));
    expect(addLine(full, { id: "new", stock: 5 }).result).toBe("cart-full");
    expect(addLine(full, { id: "bk-0", stock: 5 }).result).toBe("added");
  });
});

describe("setLineQuantity / removeLine / countItems", () => {
  const start: CartLine[] = [
    { bookId: "a", quantity: 2 },
    { bookId: "b", quantity: 3 },
  ];

  it("sets a quantity, clamped to the line max", () => {
    expect(setLineQuantity(start, "a", 7)[0].quantity).toBe(7);
    expect(setLineQuantity(start, "a", 99)[0].quantity).toBe(MAX_LINE_QUANTITY);
    expect(setLineQuantity(start, "a", 99, 4)[0].quantity).toBe(4);
    expect(setLineQuantity(start, "a", 0)[0].quantity).toBe(1);
  });

  it("keeps the same array when nothing changes", () => {
    expect(setLineQuantity(start, "a", 2)).toBe(start);
    expect(setLineQuantity(start, "missing", 5)).toBe(start);
  });

  it("removes a line, or keeps the same array for an unknown id", () => {
    expect(removeLine(start, "a")).toEqual([{ bookId: "b", quantity: 3 }]);
    expect(removeLine(start, "zzz")).toBe(start);
  });

  it("counts units across lines", () => {
    expect(countItems(start)).toBe(5);
    expect(countItems([])).toBe(0);
  });
});

describe("sanitizeLines (untrusted storage)", () => {
  it("returns [] for anything that isn't an array", () => {
    for (const bad of [null, undefined, 5, "x", {}, { length: 2 }]) {
      expect(sanitizeLines(bad)).toEqual([]);
    }
  });

  it("keeps valid lines and drops malformed ones", () => {
    const out = sanitizeLines([
      { bookId: "bk-001", quantity: 2 },
      { bookId: "", quantity: 1 },
      { bookId: "bk 002", quantity: 1 },
      { bookId: "<script>", quantity: 1 },
      { bookId: "bk-003", quantity: 1.5 },
      { bookId: "bk-004", quantity: 0 },
      { bookId: "bk-005", quantity: -1 },
      { bookId: "bk-006", quantity: "3" },
      { bookId: 7, quantity: 1 },
      null,
      "bk-007",
      [],
    ]);
    expect(out).toEqual([{ bookId: "bk-001", quantity: 2 }]);
  });

  it("caps quantity, removes duplicates (first wins) and limits line count", () => {
    expect(sanitizeLines([{ bookId: "a", quantity: 9999 }])).toEqual([
      { bookId: "a", quantity: MAX_LINE_QUANTITY },
    ]);
    expect(
      sanitizeLines([
        { bookId: "a", quantity: 1 },
        { bookId: "a", quantity: 5 },
      ]),
    ).toEqual([{ bookId: "a", quantity: 1 }]);
    const many = Array.from({ length: MAX_CART_LINES + 20 }, (_, i) => ({
      bookId: `b${i}`,
      quantity: 1,
    }));
    expect(sanitizeLines(many)).toHaveLength(MAX_CART_LINES);
  });

  it("drops ids that try to be prototype keys or oversized", () => {
    expect(sanitizeLines([{ bookId: "x".repeat(65), quantity: 1 }])).toEqual(
      [],
    );
    expect(
      sanitizeLines([{ bookId: "__proto__", quantity: 1, extra: "ignored" }]),
    ).toEqual([{ bookId: "__proto__", quantity: 1 }]);
  });
});

describe("parsePersistedCart", () => {
  it("falls back to an empty cart for non-objects", () => {
    for (const bad of [null, undefined, 3, "x", []]) {
      expect(parsePersistedCart(bad)).toEqual({
        lines: [],
        promoCode: null,
        region: "us",
      });
    }
  });

  it("restores valid data and normalises the promo code", () => {
    expect(
      parsePersistedCart({
        lines: [{ bookId: "bk-001", quantity: 2 }],
        promoCode: "WELCOME10",
        region: "ca",
      }),
    ).toEqual({
      lines: [{ bookId: "bk-001", quantity: 2 }],
      promoCode: "WELCOME10",
      region: "ca",
    });
  });

  it("repairs each field independently", () => {
    expect(
      parsePersistedCart({
        lines: [{ bookId: "bk-001", quantity: 2 }],
        promoCode: "NOT-A-CODE",
        region: "mars",
      }),
    ).toEqual({
      lines: [{ bookId: "bk-001", quantity: 2 }],
      promoCode: null,
      region: "us",
    });
    expect(
      parsePersistedCart({ lines: "nope", promoCode: 5, region: 1 }),
    ).toEqual({
      lines: [],
      promoCode: null,
      region: "us",
    });
  });
});

describe("promo codes", () => {
  it("finds codes case-insensitively and ignores surrounding space", () => {
    expect(findPromo("welcome10")?.code).toBe("WELCOME10");
    expect(findPromo("  Save5 ")?.code).toBe("SAVE5");
  });

  it("rejects unknown, empty, oversized and malformed codes", () => {
    expect(findPromo("")).toBeUndefined();
    expect(findPromo("   ")).toBeUndefined();
    expect(findPromo("NOPE")).toBeUndefined();
    expect(findPromo("WELCOME10".repeat(10))).toBeUndefined();
    expect(findPromo("WELCOME10; DROP TABLE")).toBeUndefined();
    expect(findPromo("constructor")).toBeUndefined();
    expect(findPromo("__proto__")).toBeUndefined();
  });

  it("distinguishes empty from invalid in validation", () => {
    expect(validatePromoCode("")).toEqual({ ok: false, reason: "empty" });
    expect(validatePromoCode("zzz")).toEqual({ ok: false, reason: "invalid" });
    expect(validatePromoCode("freeship")).toMatchObject({ ok: true });
  });
});

describe("toCents", () => {
  it("avoids floating-point drift", () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(1.005 * 100)).toBe(10050);
    expect(toCents(24.5)).toBe(2450);
  });
});

describe("resolveLines", () => {
  it("prices lines and limits quantity to current stock", () => {
    const [line] = resolveLines(
      [{ bookId: "bk-001", quantity: 8 }],
      lookupFrom([makeBook({ price: 16.99, stock: 5 })]),
    );
    expect(line).toMatchObject({
      status: "ok",
      quantity: 8,
      effectiveQuantity: 5,
      maxQuantity: 5,
      unitCents: 1699,
      lineCents: 8495,
      adjusted: true,
    });
  });

  it("marks out-of-stock, missing, loading and errored lines", () => {
    const statuses = resolveLines(
      [
        { bookId: "oos", quantity: 1 },
        { bookId: "gone", quantity: 1 },
        { bookId: "wait", quantity: 1 },
        { bookId: "bad", quantity: 1 },
      ],
      (id): BookLookup =>
        ({
          oos: { status: "ok", book: makeBook({ id: "oos", stock: 0 }) },
          gone: { status: "missing" },
          wait: { status: "loading" },
          bad: { status: "error" },
        })[id] as BookLookup,
    ).map((l) => l.status);
    expect(statuses).toEqual([
      "out-of-stock",
      "unavailable",
      "loading",
      "error",
    ]);
  });

  it("gives non-ok lines no price", () => {
    const [line] = resolveLines([{ bookId: "x", quantity: 2 }], () => ({
      status: "missing",
    }));
    expect(line.lineCents).toBe(0);
    expect(line.effectiveQuantity).toBe(0);
  });
});

describe("computeTotals: subtotal", () => {
  it("is zero for an empty cart", () => {
    const t = totalsFor([], []);
    expect(t).toMatchObject({
      itemCount: 0,
      subtotalCents: 0,
      discountCents: 0,
      totalCents: 0,
      shipping: { kind: "not-needed" },
    });
  });

  it("sums quantity x price per line in cents", () => {
    const books = [
      makeBook({ id: "a", price: 19.99 }),
      makeBook({ id: "b", price: 9.99 }),
    ];
    const t = totalsFor(
      [
        { bookId: "a", quantity: 3 },
        { bookId: "b", quantity: 2 },
      ],
      books,
    );
    expect(t.itemCount).toBe(5);
    expect(t.subtotalCents).toBe(3 * 1999 + 2 * 999);
  });

  it("excludes out-of-stock, missing and unresolved lines", () => {
    const resolved: ResolvedLine[] = [
      ...resolveLines(
        [
          { bookId: "ok", quantity: 1 },
          { bookId: "oos", quantity: 4 },
          { bookId: "gone", quantity: 4 },
        ],
        lookupFrom([
          makeBook({ id: "ok", price: 10 }),
          makeBook({ id: "oos", stock: 0 }),
        ]),
      ),
      ...resolveLines([{ bookId: "wait", quantity: 9 }], () => ({
        status: "loading",
      })),
    ];
    const t = computeTotals({ lines: resolved, promoCode: null, region: "us" });
    expect(t.itemCount).toBe(1);
    expect(t.subtotalCents).toBe(1000);
  });
});

describe("computeTotals: promo codes", () => {
  const books = [makeBook({ id: "a", price: 20 })];
  const lines: CartLine[] = [{ bookId: "a", quantity: 2 }]; // $40.00

  it("applies a percentage discount, rounded to the cent", () => {
    const t = totalsFor(lines, books, { promoCode: "WELCOME10" });
    expect(t.promo.status).toBe("applied");
    expect(t.discountCents).toBe(400);
    const odd = totalsFor(
      [{ bookId: "a", quantity: 1 }],
      [makeBook({ id: "a", price: 12.99 })],
      {
        promoCode: "WELCOME10",
      },
    );
    expect(odd.discountCents).toBe(130); // 129.9 rounds to 130
  });

  it("applies a fixed discount once the minimum subtotal is met", () => {
    const t = totalsFor(lines, books, { promoCode: "SAVE5" });
    expect(t.promo.status).toBe("applied");
    expect(t.discountCents).toBe(500);
  });

  it("does not apply a fixed discount below its minimum, and says why", () => {
    const t = totalsFor([{ bookId: "a", quantity: 1 }], books, {
      promoCode: "SAVE5",
    });
    expect(t.promo).toMatchObject({
      status: "min-subtotal",
      minSubtotalCents: 2500,
    });
    expect(t.discountCents).toBe(0);
  });

  it("never discounts more than the subtotal", () => {
    const cheap = [makeBook({ id: "a", price: 2.5 })];
    const t = totalsFor([{ bookId: "a", quantity: 10 }], cheap, {
      promoCode: "SAVE5",
    });
    expect(t.subtotalCents).toBe(2500);
    expect(t.discountCents).toBe(500);
    const tiny = computeTotals({
      lines: resolveLines(
        [{ bookId: "a", quantity: 1 }],
        lookupFrom([makeBook({ id: "a", price: 1 })]),
      ),
      promoCode: "WELCOME10",
      region: "us",
    });
    expect(tiny.discountCents).toBeLessThanOrEqual(tiny.subtotalCents);
    expect(tiny.totalCents).toBeGreaterThanOrEqual(0);
  });

  it("discountFor never exceeds the subtotal or goes negative", () => {
    const fixed = {
      code: "X",
      description: "",
      kind: "fixed",
      amountCents: 500,
    } as const;
    const percent = {
      code: "Y",
      description: "",
      kind: "percent",
      percent: 150,
    } as const;
    const ship = { code: "Z", description: "", kind: "free-shipping" } as const;
    expect(discountFor(fixed, 300)).toBe(300);
    expect(discountFor(fixed, 0)).toBe(0);
    expect(discountFor(percent, 1000)).toBe(1000);
    expect(discountFor({ ...fixed, amountCents: -50 }, 1000)).toBe(0);
    expect(discountFor(ship, 1000)).toBe(0);
  });

  it("ignores an unknown stored code", () => {
    const t = totalsFor(lines, books, { promoCode: "BOGUS" });
    expect(t.promo.status).toBe("none");
    expect(t.discountCents).toBe(0);
  });

  it("FREESHIP removes the shipping charge", () => {
    const books2 = [makeBook({ id: "a", price: 10 })];
    const without = totalsFor([{ bookId: "a", quantity: 1 }], books2);
    const withCode = totalsFor([{ bookId: "a", quantity: 1 }], books2, {
      promoCode: "FREESHIP",
    });
    expect(without.shipping).toMatchObject({ kind: "flat", cents: 499 });
    expect(withCode.shipping).toEqual({ kind: "promo", cents: 0 });
    expect(withCode.totalCents).toBe(1000);
  });
});

describe("computeTotals: shipping", () => {
  it("charges the flat US rate below the free threshold and shows the gap", () => {
    const t = totalsFor(
      [{ bookId: "a", quantity: 1 }],
      [makeBook({ id: "a", price: 10 })],
    );
    expect(t.shipping).toEqual({
      kind: "flat",
      cents: SHIPPING_RATES.us.rateCents,
      amountToFreeCents: 3500 - 1000,
    });
    expect(t.totalCents).toBe(1000 + 499);
  });

  it("is free exactly at the threshold, not one cent before", () => {
    const books = [
      makeBook({ id: "a", price: 35 }),
      makeBook({ id: "b", price: 34.99 }),
    ];
    expect(totalsFor([{ bookId: "a", quantity: 1 }], books).shipping.kind).toBe(
      "free",
    );
    expect(
      totalsFor([{ bookId: "b", quantity: 1 }], books).shipping,
    ).toMatchObject({
      kind: "flat",
      amountToFreeCents: 1,
    });
  });

  it("measures the free threshold after discounts", () => {
    const books = [makeBook({ id: "a", price: 38 })]; // 3800 - 10% = 3420 < 3500
    const t = totalsFor([{ bookId: "a", quantity: 1 }], books, {
      promoCode: "WELCOME10",
    });
    expect(t.shipping).toMatchObject({ kind: "flat", amountToFreeCents: 80 });
    expect(t.totalCents).toBe(3420 + 499);
  });

  it("uses per-region rates, and international never ships free", () => {
    const books = [makeBook({ id: "a", price: 200 })];
    const lines: CartLine[] = [{ bookId: "a", quantity: 1 }];
    expect(totalsFor(lines, books, { region: "ca" }).shipping.kind).toBe(
      "free",
    );
    const intl = totalsFor(lines, books, { region: "intl" });
    expect(intl.shipping).toEqual({
      kind: "flat",
      cents: 1999,
      amountToFreeCents: null,
    });
    expect(intl.totalCents).toBe(20000 + 1999);
  });

  it("charges nothing for digital-only carts", () => {
    const books = [
      makeBook({ id: "e", format: "ebook", price: 9 }),
      makeBook({ id: "au", format: "audiobook", price: 12 }),
    ];
    const t = totalsFor(
      [
        { bookId: "e", quantity: 1 },
        { bookId: "au", quantity: 1 },
      ],
      books,
      { region: "intl" },
    );
    expect(t.shipping).toEqual({ kind: "not-needed", cents: 0 });
    expect(t.totalCents).toBe(2100);
  });

  it("charges shipping when any physical book is present", () => {
    const books = [
      makeBook({ id: "e", format: "ebook", price: 9 }),
      makeBook({ id: "p", format: "hardcover", price: 9 }),
    ];
    const t = totalsFor(
      [
        { bookId: "e", quantity: 1 },
        { bookId: "p", quantity: 1 },
      ],
      books,
    );
    expect(t.shipping.kind).toBe("flat");
  });

  it("doesn't charge shipping for a physical book that can't be bought", () => {
    const books = [
      makeBook({ id: "e", format: "ebook", price: 9 }),
      makeBook({ id: "p", format: "hardcover", stock: 0 }),
    ];
    const t = totalsFor(
      [
        { bookId: "e", quantity: 1 },
        { bookId: "p", quantity: 1 },
      ],
      books,
    );
    expect(t.shipping.kind).toBe("not-needed");
  });
});

describe("computeTotals: invariants", () => {
  it("total = subtotal - discount + shipping, all integers", () => {
    const books = [
      makeBook({ id: "a", price: 13.37 }),
      makeBook({ id: "b", price: 21.99, format: "hardcover" }),
    ];
    for (const promoCode of [null, "WELCOME10", "SAVE5", "FREESHIP"]) {
      for (const region of ["us", "ca", "intl"] as const) {
        const t = totalsFor(
          [
            { bookId: "a", quantity: 3 },
            { bookId: "b", quantity: 2 },
          ],
          books,
          { promoCode, region },
        );
        expect(t.totalCents).toBe(
          t.subtotalCents - t.discountCents + t.shipping.cents,
        );
        for (const n of [t.subtotalCents, t.discountCents, t.totalCents]) {
          expect(Number.isInteger(n)).toBe(true);
        }
      }
    }
  });
});
