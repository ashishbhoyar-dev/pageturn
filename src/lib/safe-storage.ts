import {
  createJSONStorage,
  type PersistStorage,
  type StorageValue,
} from "zustand/middleware";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * JSON storage for Zustand's `persist` that never throws. Storage can be
 * blocked, full, or hold anything (it is user-editable); none of that may
 * break the page. Unreadable data is treated as "nothing saved", and every
 * store validates what it loads in its own `merge`.
 */
export function createSafeStorage<S>(
  getStorage: () => StorageLike,
): PersistStorage<S> {
  const json = createJSONStorage<S>(getStorage);
  return {
    getItem: (name) => {
      try {
        const value = json?.getItem(name) as unknown;
        return (value ?? null) as StorageValue<S> | null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        void json?.setItem(name, value);
      } catch {
        // Quota exceeded or storage blocked: the in-memory state still works.
      }
    },
    removeItem: (name) => {
      try {
        void json?.removeItem(name);
      } catch {
        // Nothing to clean up.
      }
    },
  };
}

/** `window.localStorage`; throws on the server or when storage is blocked. */
export function browserStorage(): StorageLike {
  return window.localStorage;
}
