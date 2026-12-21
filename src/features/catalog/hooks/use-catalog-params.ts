"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  CATALOG_PATH,
  EMPTY_CATALOG_PARAMS,
  parseCatalogParams,
  toCatalogQuery,
  type CatalogParams,
} from "../lib/catalog-params";

interface SetParamsOptions {
  /** `replace` avoids a history entry per keystroke/step. Default: `push`. */
  history?: "push" | "replace";
}

export function catalogHref(params: CatalogParams): string {
  const query = toCatalogQuery(params);
  return query ? `${CATALOG_PATH}?${query}` : CATALOG_PATH;
}

/**
 * Catalog state lives in the URL. Changing anything other than `page` resets
 * to page 1. Must be rendered inside a <Suspense> boundary.
 */
export function useCatalogParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = searchParams.toString();

  const params = useMemo(
    () => parseCatalogParams(new URLSearchParams(key)),
    [key],
  );

  // Several updates can happen before the URL catches up (two quick clicks);
  // build each one on the latest requested state, not the rendered one.
  const latest = useRef(params);
  useEffect(() => {
    latest.current = params;
  }, [params]);

  const setParams = useCallback(
    (
      patch: Partial<CatalogParams>,
      { history = "push" }: SetParamsOptions = {},
    ) => {
      const next: CatalogParams = { ...latest.current, ...patch };
      if (!("page" in patch)) next.page = 1;
      latest.current = next;

      const query = toCatalogQuery(next);
      const url = query ? `${pathname}?${query}` : pathname;
      if (history === "replace") router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [pathname, router],
  );

  const reset = useCallback(
    () => setParams({ ...EMPTY_CATALOG_PARAMS, sort: latest.current.sort }),
    [setParams],
  );

  return { params, setParams, reset };
}
