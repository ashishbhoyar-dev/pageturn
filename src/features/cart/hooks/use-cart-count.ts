"use client";

import { selectItemCount, useCartStore } from "../store/cart-store";

/** Total number of units in the cart. 0 until the saved cart has loaded. */
export function useCartCount(): number {
  return useCartStore(selectItemCount);
}
