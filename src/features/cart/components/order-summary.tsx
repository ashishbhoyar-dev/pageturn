"use client";

import { formatCents } from "@/lib/format";
import type { CartView } from "../hooks/use-cart-view";
import { PromoCodeField } from "./promo-code-field";
import { ShippingEstimate } from "./shipping-estimate";

/** Subtotal, discount, shipping and total, with the promo and shipping controls. */
export function OrderSummary({
  view,
  children,
}: {
  view: CartView;
  /** Actions shown under the total (checkout / continue shopping). */
  children?: React.ReactNode;
}) {
  const { totals, promoCode, region, isLoading } = view;
  const { shipping } = totals;

  return (
    <div
      aria-busy={isLoading}
      className="flex flex-col gap-5 rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h2 className="text-lg font-semibold">Order summary</h2>

      <PromoCodeField promoCode={promoCode} totals={totals} />
      <ShippingEstimate region={region} totals={totals} />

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
            <dt>Discount</dt>
            <dd>−{formatCents(totals.discountCents)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt>Shipping (estimate)</dt>
          <dd>
            {shipping.kind === "flat"
              ? formatCents(shipping.cents)
              : shipping.kind === "not-needed"
                ? "—"
                : "Free"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
          <dt>Estimated total</dt>
          <dd data-testid="cart-total">{formatCents(totals.totalCents)}</dd>
        </div>
      </dl>
      <p className="-mt-2 text-xs text-muted-foreground">
        {isLoading ? "Updating prices… " : ""}
        Taxes are calculated at checkout.
      </p>

      {children}
    </div>
  );
}
