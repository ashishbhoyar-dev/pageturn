"use client";

import { RotateCw, SearchX } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useBooks } from "../hooks/use-books";
import { catalogHref, useCatalogParams } from "../hooks/use-catalog-params";
import {
  CATALOG_PAGE_SIZE,
  hasCriteria,
  toListParams,
  type CatalogParams,
} from "../lib/catalog-params";
import { BookCard } from "./book-card";
import { BookCardSkeleton } from "./book-card-skeleton";
import { CatalogSearch } from "./catalog-search";
import { FilterPanel } from "./filter-panel";
import { MobileFilters } from "./mobile-filters";
import { Pagination } from "./pagination";
import { SortSelect } from "./sort-select";

const GRID =
  "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4";
const CARD_SIZES = "(min-width: 1280px) 20vw, (min-width: 768px) 28vw, 50vw";

const NO_FILTERS: Partial<CatalogParams> = {
  genre: [],
  format: [],
  minPrice: undefined,
  maxPrice: undefined,
  minRating: undefined,
};

/** Must be rendered inside a <Suspense> boundary (reads the URL). */
export function CatalogView() {
  const { params, setParams, reset } = useCatalogParams();
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useBooks(toListParams(params));
  const resultsTop = useRef<HTMLDivElement>(null);

  // A stale or hand-edited ?page= beyond the last page: go to the last page.
  const lastPage = data && !isPlaceholderData ? data.totalPages : undefined;
  useEffect(() => {
    if (lastPage !== undefined && params.page > lastPage) {
      setParams({ page: lastPage }, { history: "replace" });
    }
  }, [lastPage, params.page, setParams]);

  const clearFilters = () => setParams(NO_FILTERS);
  const total = data?.total;
  const settled = data && !isPlaceholderData;

  const countText = isError
    ? ""
    : total === undefined
      ? "Loading books…"
      : `${total} ${total === 1 ? "book" : "books"}`;

  return (
    <section className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <h1 className="mb-6 text-headline">Browse books</h1>

      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
            <FilterPanel
              params={params}
              setParams={setParams}
              onClear={clearFilters}
            />
          </div>
        </aside>

        <div ref={resultsTop} className="min-w-0 scroll-mt-24">
          <div className="flex flex-col gap-3">
            <CatalogSearch
              value={params.q}
              onCommit={(q) => setParams({ q }, { history: "replace" })}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <MobileFilters
                params={params}
                setParams={setParams}
                onClear={clearFilters}
                total={settled ? total : undefined}
              />
              <p
                role="status"
                aria-live="polite"
                className="order-last min-h-5 w-full text-sm text-muted-foreground sm:order-none sm:w-auto sm:flex-1"
              >
                {countText}
              </p>
              <div className="ml-auto">
                <SortSelect
                  value={params.sort}
                  onChange={(sort) => setParams({ sort })}
                />
              </div>
            </div>
          </div>

          <div
            aria-busy={isPending || isFetching}
            className={`mt-6 transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}
          >
            {isPending ? (
              <div className={GRID}>
                {Array.from({ length: CATALOG_PAGE_SIZE }, (_, i) => (
                  <BookCardSkeleton key={i} />
                ))}
              </div>
            ) : isError ? (
              <div
                role="alert"
                className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center"
              >
                <p className="text-lg font-semibold">
                  We couldn&apos;t load the catalog.
                </p>
                <p className="text-muted-foreground">
                  Check your connection and try again.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-10 px-4"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                >
                  <RotateCw aria-hidden="true" /> Try again
                </Button>
              </div>
            ) : data.total === 0 && settled ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
                <SearchX
                  aria-hidden="true"
                  className="size-10 text-muted-foreground"
                />
                <h2 className="text-lg font-semibold">No books found</h2>
                <p className="max-w-md text-muted-foreground">
                  {hasCriteria(params)
                    ? "Nothing matches your search and filters. Try fewer filters or a different search."
                    : "The catalog is empty right now. Please check back soon."}
                </p>
                {hasCriteria(params) && (
                  <Button
                    type="button"
                    size="lg"
                    className="h-10 px-4"
                    onClick={reset}
                  >
                    Clear search and filters
                  </Button>
                )}
              </div>
            ) : (
              <>
                <ul className={GRID}>
                  {data.items.map((book) => (
                    <li key={book.id}>
                      <BookCard
                        book={book}
                        sizes={CARD_SIZES}
                        headingLevel="h2"
                      />
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={params.page}
                  totalPages={data.totalPages}
                  hrefFor={(page) => catalogHref({ ...params, page })}
                  onNavigate={() =>
                    resultsTop.current?.scrollIntoView({ block: "start" })
                  }
                />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
