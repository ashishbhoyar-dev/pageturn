"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BookCard,
  BookCardSkeleton,
  useBooks,
  type BookListParams,
} from "@/features/catalog";

interface BookSectionProps {
  id: string;
  title: string;
  description: string;
  params: BookListParams;
  /** Number of skeleton cards while loading; match `params.pageSize`. */
  count?: number;
}

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-6";

export function BookSection({
  id,
  title,
  description,
  params,
  count = 4,
}: BookSectionProps) {
  const { data, isPending, isError, refetch, isFetching } = useBooks(params);
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      aria-busy={isPending}
      className="mx-auto w-full max-w-page scroll-mt-24 px-gutter pt-section"
    >
      <div className="mb-6 flex flex-col gap-1">
        <h2 id={headingId} className="text-headline">
          {title}
        </h2>
        <p className="text-muted-foreground">{description}</p>
      </div>

      {isPending ? (
        <div className={GRID}>
          {Array.from({ length: count }, (_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center"
        >
          <p className="text-muted-foreground">
            We couldn&apos;t load these books.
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
      ) : data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          Nothing here yet. Check back soon.
        </p>
      ) : (
        <ul className={GRID}>
          {data.items.map((book) => (
            <li key={book.id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
