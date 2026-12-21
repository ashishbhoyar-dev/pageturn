"use client";

import { useEffect } from "react";
import {
  AUTH_STORAGE_KEY,
  hydrateAuth,
  useAuthStore,
} from "../store/auth-store";

/** Loads the saved user after mount and follows sign in/out in other tabs. */
export function AuthSync() {
  useEffect(() => {
    void hydrateAuth();

    function onStorage(event: StorageEvent) {
      if (event.key === AUTH_STORAGE_KEY || event.key === null) {
        void useAuthStore.persist.rehydrate();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
