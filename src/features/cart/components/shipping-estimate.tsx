"use client";

import { useId } from "react";
import { formatCents } from "@/lib/format";
import {
  SHIPPING_RATES,
  SHIPPING_REGIONS,
  isShippingRegion,
  type CartTotals,
  type ShippingRegion,
} from "../lib/cart-logic";
import { useCartStore } from "../store/cart-store";

interface ShippingEstimateProps {
  region: ShippingRegion;
  totals: CartTotals;
}

export function ShippingEstimate({ region, totals }: ShippingEstimateProps) {
  const setRegion = useCartStore((s) => s.setRegion);
  const id = useId();
  const { shipping } = totals;
  const rate = SHIPPING_RATES[region];

  let hint: string;
  if (shipping.kind === "not-needed") {
    hint = "Digital items don't need shipping.";
  } else if (shipping.kind === "promo") {
    hint = `Free with your promo code. Arrives in ${rate.eta}.`;
  } else if (shipping.kind === "free") {
    hint = `You've unlocked free shipping. Arrives in ${rate.eta}.`;
  } else if (shipping.amountToFreeCents !== null) {
    hint = `Add ${formatCents(shipping.amountToFreeCents)} more for free shipping. Arrives in ${rate.eta}.`;
  } else {
    hint = `Arrives in ${rate.eta}.`;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Ship to
      </label>
      <select
        id={id}
        value={region}
        onChange={(e) => {
          if (isShippingRegion(e.target.value)) setRegion(e.target.value);
        }}
        className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:[&>option]:bg-popover"
      >
        {SHIPPING_REGIONS.map((r) => (
          <option key={r} value={r}>
            {SHIPPING_RATES[r].label}
          </option>
        ))}
      </select>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
