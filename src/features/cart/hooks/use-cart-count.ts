"use client";

import { useSyncExternalStore } from "react";
import { getCount, getServerCount, subscribe } from "../store/cart-store";

/** Total number of units in the cart. 0 on the server and during hydration. */
export function useCartCount(): number {
  return useSyncExternalStore(subscribe, getCount, getServerCount);
}
