import { describe, expect, it } from "vitest";
import {
  MAX_WISHLIST_ITEMS,
  sanitizeWishlist,
  toggleWishlist,
} from "./wishlist-logic";

describe("sanitizeWishlist", () => {
  it("keeps valid ids in order and drops duplicates", () => {
    expect(sanitizeWishlist(["bk-001", "bk-002", "bk-001"])).toEqual([
      "bk-001",
      "bk-002",
    ]);
  });

  it("drops non-strings and ids with unsafe characters", () => {
    expect(
      sanitizeWishlist([1, null, {}, "", "a b", "../x", "<script>", "bk-3"]),
    ).toEqual(["bk-3"]);
  });

  it("returns an empty list for anything that is not an array", () => {
    expect(sanitizeWishlist(undefined)).toEqual([]);
    expect(sanitizeWishlist("bk-001")).toEqual([]);
    expect(sanitizeWishlist({ 0: "bk-001" })).toEqual([]);
  });

  it("caps the list", () => {
    const many = Array.from(
      { length: MAX_WISHLIST_ITEMS + 20 },
      (_, i) => `b${i}`,
    );
    expect(sanitizeWishlist(many)).toHaveLength(MAX_WISHLIST_ITEMS);
  });
});

describe("toggleWishlist", () => {
  it("adds new ids at the front", () => {
    expect(toggleWishlist(["bk-1"], "bk-2")).toEqual({
      ids: ["bk-2", "bk-1"],
      result: "added",
    });
  });

  it("removes ids that are already saved", () => {
    expect(toggleWishlist(["bk-2", "bk-1"], "bk-2")).toEqual({
      ids: ["bk-1"],
      result: "removed",
    });
  });

  it("refuses to add past the cap but still allows removing", () => {
    const full = Array.from({ length: MAX_WISHLIST_ITEMS }, (_, i) => `b${i}`);
    expect(toggleWishlist(full, "extra")).toEqual({
      ids: full,
      result: "full",
    });
    expect(toggleWishlist(full, "b0").result).toBe("removed");
  });
});
