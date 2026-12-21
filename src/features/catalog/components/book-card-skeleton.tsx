import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors `BookCard`'s box model so loading -> loaded doesn't shift layout. */
export function BookCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-xl border bg-card"
    >
      <Skeleton className="aspect-[2/3] rounded-none" />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex min-h-10 flex-col justify-center gap-1.5">
          <Skeleton className="h-3.5 w-11/12" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-1/2" />
        </div>
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-24" />
        </div>
        <div className="flex h-6 items-center justify-between pt-1">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="mt-auto pt-2">
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
