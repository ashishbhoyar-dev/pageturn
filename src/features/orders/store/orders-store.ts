import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  browserStorage,
  createSafeStorage,
  type StorageLike,
} from "@/lib/safe-storage";
import { sanitizeOrders, withOrder, type Order } from "../lib/order-schema";

/**
 * Orders placed in this browser. There is no backend yet, so this is the only
 * record: it lives in localStorage on this device. Everything read back is
 * untrusted and validated.
 */

export const ORDERS_STORAGE_KEY = "pageturn.orders.v1";

export interface OrdersState {
  orders: Order[];
  /** False until saved orders have been read (done after hydration). */
  hydrated: boolean;
  addOrder: (order: Order) => void;
  clearOrders: () => void;
}

export function createOrdersStore(getStorage: () => StorageLike) {
  return create<OrdersState>()(
    persist(
      (set, get) => ({
        orders: [],
        hydrated: false,
        addOrder: (order) => set({ orders: withOrder(get().orders, order) }),
        clearOrders: () => set({ orders: [] }),
      }),
      {
        name: ORDERS_STORAGE_KEY,
        version: 1,
        storage: createSafeStorage<{ orders: Order[] }>(getStorage),
        skipHydration: true,
        partialize: ({ orders }) => ({ orders }),
        merge: (persisted, current) => ({
          ...current,
          orders: sanitizeOrders((persisted as { orders?: unknown })?.orders),
        }),
      },
    ),
  );
}

export const useOrdersStore = createOrdersStore(browserStorage);

/** Reads the saved orders. Safe to call repeatedly (e.g. on cross-tab changes). */
export async function hydrateOrders(
  store: ReturnType<typeof createOrdersStore> = useOrdersStore,
): Promise<void> {
  await store.persist.rehydrate();
  store.setState({ hydrated: true });
}
