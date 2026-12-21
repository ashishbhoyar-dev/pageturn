"use client";

import { RotateCw, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AddToCartButton } from "@/features/cart";
import {
  ApiError,
  bookKeys,
  bookPath,
  fetchBook,
} from "@/features/catalog/client";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useWishlistStore } from "../store/wishlist-store";

function WishlistSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="aspect-[2/3] rounded-xl" />
      ))}
      <span className="sr-only" role="status">
        Loading your wishlist…
      </span>
    </div>
  );
}

function EmptyWishlist() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <h2 className="text-lg font-semibold">Your wishlist is empty</h2>
      <p className="max-w-sm text-muted-foreground">
        Tap the heart on any book to save it here for later.
      </p>
      <Link
        href="/catalog"
        className={cn(buttonVariants({ size: "lg" }), "mt-2 h-10 px-4")}
      >
        Browse books
      </Link>
    </div>
  );
}

export function WishlistPageView() {
  const hydrated = useWishlistStore((s) => s.hydrated);
  const ids = useWishlistStore((s) => s.ids);
  const remove = useWishlistStore((s) => s.remove);

  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: bookKeys.detail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchBook(id, signal),
    })),
  });

  if (!hydrated) return <WishlistSkeleton />;
  if (ids.length === 0) return <EmptyWishlist />;

  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {ids.map((id, i) => {
        const query = queries[i];
        const book = query?.data;

        if (!book) {
          const missing =
            query?.isError &&
            query.error instanceof ApiError &&
            query.error.status === 404;
          return (
            <li
              key={id}
              className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-3"
              aria-busy={!query?.isError}
            >
              {query?.isError ? (
                <>
                  <p className="text-sm font-medium">
                    {missing
                      ? "This book is no longer available."
                      : "We couldn't load this book."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {!missing && (
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="h-9 px-3"
                        onClick={() => void query.refetch()}
                      >
                        <RotateCw aria-hidden="true" /> Try again
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      className="h-9 px-3"
                      onClick={() => remove(id)}
                    >
                      <Trash2 aria-hidden="true" /> Remove
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Skeleton className="aspect-[2/3] rounded-md" />
                  <span className="sr-only">Loading book details…</span>
                </>
              )}
            </li>
          );
        }

        return (
          <li
            key={id}
            className="relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground"
          >
            <div className="relative aspect-[2/3] bg-muted">
              <Image
                src={book.coverUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col gap-1 p-3">
              <h3 className="line-clamp-2 min-h-10 text-base leading-5 font-semibold">
                <Link
                  href={bookPath(book.id)}
                  className="outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                >
                  {book.title}
                </Link>
              </h3>
              <p className="truncate text-sm text-muted-foreground">
                {book.author}
              </p>
              <p className="pt-1 text-base font-semibold">
                {formatPrice(book.price)}
              </p>
              <div className="relative z-10 mt-auto flex flex-col gap-2 pt-2">
                <AddToCartButton book={book} />
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="h-10 text-muted-foreground"
                  onClick={() => remove(book.id)}
                  aria-label={`Remove ${book.title} from wishlist`}
                >
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
