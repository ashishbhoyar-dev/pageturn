import { Skeleton } from "@/components/ui/skeleton";
import { BookCardSkeleton } from "./book-card-skeleton";
import { CATALOG_PAGE_SIZE } from "../lib/catalog-params";

/** Server-rendered shell shown while the URL-dependent catalog hydrates. */
export function CatalogViewFallback() {
  return (
    <section
      aria-busy="true"
      className="mx-auto w-full max-w-page px-gutter py-8 md:py-10"
    >
      <h1 className="mb-6 text-headline">Browse books</h1>
      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="hidden lg:block">
          <Skeleton className="h-96 w-full" />
        </div>
        <div className="min-w-0">
          <Skeleton className="h-10 w-full" />
          <div className="mt-3 flex items-center justify-between">
            <Skeleton className="h-10 w-28 lg:invisible" />
            <Skeleton className="h-10 w-56" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
            {Array.from({ length: CATALOG_PAGE_SIZE }, (_, i) => (
              <BookCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
