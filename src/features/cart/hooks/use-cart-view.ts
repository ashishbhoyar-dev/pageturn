"use client";

import { useQueries } from "@tanstack/react-query";
import { ApiError, bookKeys, fetchBook } from "@/features/catalog/client";
import {
  computeTotals,
  resolveLines,
  type BookLookup,
  type CartTotals,
  type ResolvedLine,
  type ShippingRegion,
} from "../lib/cart-logic";
import { useCartStore } from "../store/cart-store";

export interface CartView {
  hydrated: boolean;
  lines: ResolvedLine[];
  totals: CartTotals;
  promoCode: string | null;
  region: ShippingRegion;
  /** Some book details are still being fetched, so totals are incomplete. */
  isLoading: boolean;
  /** Some book details could not be loaded. */
  hasError: boolean;
  refetch: () => void;
}

/**
 * The cart joined with live book data. Prices and stock always come from the
 * catalog (never from storage), so a stale cart can't show a stale price.
 */
export function useCartView(): CartView {
  const hydrated = useCartStore((s) => s.hydrated);
  const stored = useCartStore((s) => s.lines);
  const promoCode = useCartStore((s) => s.promoCode);
  const region = useCartStore((s) => s.region);

  const queries = useQueries({
    queries: stored.map((line) => ({
      queryKey: bookKeys.detail(line.bookId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchBook(line.bookId, signal),
    })),
  });

  const lookup = (bookId: string): BookLookup => {
    const query = queries[stored.findIndex((l) => l.bookId === bookId)];
    if (!query) return { status: "loading" };
    if (query.data) return { status: "ok", book: query.data };
    if (query.isError) {
      return query.error instanceof ApiError && query.error.status === 404
        ? { status: "missing" }
        : { status: "error" };
    }
    return { status: "loading" };
  };

  const lines = resolveLines(stored, lookup);
  const totals = computeTotals({ lines, promoCode, region });

  return {
    hydrated,
    lines,
    totals,
    promoCode,
    region,
    isLoading: lines.some((l) => l.status === "loading"),
    hasError: lines.some((l) => l.status === "error"),
    refetch: () => {
      queries.forEach((q) => {
        if (q.isError) void q.refetch();
      });
    },
  };
}
