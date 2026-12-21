import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  browserStorage,
  createSafeStorage,
  type StorageLike,
} from "@/lib/safe-storage";
import { parseUser, type User } from "../lib/auth-schema";

/**
 * The mock "session": just the shopper's name and email, kept in localStorage
 * on this device. No password or token is ever stored. Everything read back is
 * untrusted and validated.
 */

export const AUTH_STORAGE_KEY = "pageturn.user.v1";

export interface AuthState {
  user: User | null;
  /** False until the saved user has been read (done after hydration). */
  hydrated: boolean;
  signIn: (user: User) => void;
  signOut: () => void;
}

export function createAuthStore(getStorage: () => StorageLike) {
  return create<AuthState>()(
    persist(
      (set) => ({
        user: null,
        hydrated: false,
        signIn: (user) => set({ user }),
        signOut: () => set({ user: null }),
      }),
      {
        name: AUTH_STORAGE_KEY,
        version: 1,
        storage: createSafeStorage<{ user: User | null }>(getStorage),
        skipHydration: true,
        partialize: ({ user }) => ({ user }),
        merge: (persisted, current) => ({
          ...current,
          user: parseUser((persisted as { user?: unknown })?.user),
        }),
      },
    ),
  );
}

export const useAuthStore = createAuthStore(browserStorage);

/** Reads the saved user. Safe to call repeatedly (e.g. on cross-tab changes). */
export async function hydrateAuth(
  store: ReturnType<typeof createAuthStore> = useAuthStore,
): Promise<void> {
  await store.persist.rehydrate();
  store.setState({ hydrated: true });
}
