"use client";

import { useEffect } from "react";
import {
  ORDERS_STORAGE_KEY,
  hydrateOrders,
  useOrdersStore,
} from "../store/orders-store";

/** Loads saved orders after mount and follows changes from other tabs. */
export function OrdersSync() {
  useEffect(() => {
    void hydrateOrders();

    function onStorage(event: StorageEvent) {
      if (event.key === ORDERS_STORAGE_KEY || event.key === null) {
        void useOrdersStore.persist.rehydrate();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
