"use client";

import Image from "next/image";
import { formatCents } from "@/lib/format";
import type { CartView } from "@/features/cart";

/** Items and totals for the order being placed (read-only). */
export function CheckoutSummary({ view }: { view: CartView }) {
  const { totals } = view;
  const buyable = view.lines.filter((l) => l.status === "ok" && l.book);
  const excluded = view.lines.length - buyable.length;
  const { shipping } = totals;

  return (
    <div
      aria-busy={view.isLoading}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h2 className="text-lg font-semibold">Order summary</h2>

      <ul className="flex flex-col gap-3">
        {buyable.map((line) => (
          <li key={line.bookId} className="flex items-center gap-3">
            <div className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded border bg-muted">
              <Image
                src={line.book!.coverUrl}
                alt=""
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{line.book!.title}</p>
              <p className="text-xs text-muted-foreground">
                Qty {line.effectiveQuantity} · {formatCents(line.unitCents)}{" "}
                each
              </p>
            </div>
            <p className="text-sm font-medium">{formatCents(line.lineCents)}</p>
          </li>
        ))}
      </ul>

      {excluded > 0 && (
        <p className="rounded-md bg-muted/60 p-2 text-xs">
          {excluded === 1
            ? "1 item in your cart can't be purchased right now and isn't included."
            : `${excluded} items in your cart can't be purchased right now and aren't included.`}
        </p>
      )}

      <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt>
            Subtotal ({totals.itemCount}{" "}
            {totals.itemCount === 1 ? "item" : "items"})
          </dt>
          <dd>{formatCents(totals.subtotalCents)}</dd>
        </div>
        {totals.discountCents > 0 && (
          <div className="flex justify-between gap-4 text-emerald-700 dark:text-emerald-400">
            <dt>Discount{view.promoCode ? ` (${view.promoCode})` : ""}</dt>
            <dd>−{formatCents(totals.discountCents)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt>Shipping</dt>
          <dd>
            {shipping.kind === "flat"
              ? formatCents(shipping.cents)
              : shipping.kind === "not-needed"
                ? "—"
                : "Free"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd data-testid="checkout-total">{formatCents(totals.totalCents)}</dd>
        </div>
      </dl>
      <p className="-mt-2 text-xs text-muted-foreground">
        No taxes are added in this demo.
      </p>
    </div>
  );
}
