"use client";

import { RotateCw, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { bookPath } from "@/features/catalog/client";
import { formatCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ResolvedLine } from "../lib/cart-logic";
import { useCartStore } from "../store/cart-store";
import { QuantityStepper } from "./quantity-stepper";

interface CartLineItemProps {
  line: ResolvedLine;
  /** Smaller layout for the drawer. */
  compact?: boolean;
  onRemove: (title: string) => void;
  /** Called when the shopper follows the book link (e.g. to close the drawer). */
  onNavigate?: () => void;
  onRetry: () => void;
}

export function CartLineItem({
  line,
  compact = false,
  onRemove,
  onNavigate,
  onRetry,
}: CartLineItemProps) {
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const { book } = line;
  const title = book?.title ?? "this book";
  const thumb = compact ? "w-14" : "w-20 sm:w-24";

  function remove() {
    removeItem(line.bookId);
    onRemove(title);
  }

  // Placeholder rows while details load or fail to load.
  if (!book) {
    return (
      <div
        className="flex items-center gap-3 py-4"
        aria-busy={line.status === "loading"}
      >
        <div
          className={cn(
            "aspect-[2/3] shrink-0 self-start rounded-md bg-muted",
            thumb,
            line.status === "loading" && "motion-safe:animate-pulse",
          )}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {line.status === "loading" ? (
            <>
              <div className="h-4 w-2/3 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-3 w-1/3 rounded bg-muted motion-safe:animate-pulse" />
              <span className="sr-only">Loading book details…</span>
            </>
          ) : (
            <>
              <p className="font-medium">
                {line.status === "unavailable"
                  ? "This book is no longer available."
                  : "We couldn't load this book."}
              </p>
              <div className="flex flex-wrap gap-2">
                {line.status === "error" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-9 px-3"
                    onClick={onRetry}
                  >
                    <RotateCw aria-hidden="true" /> Try again
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="h-9 px-3"
                  onClick={remove}
                  aria-label="Remove this book from cart"
                >
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const unavailable = line.status === "out-of-stock";

  return (
    <div
      className={cn("flex gap-3 py-4 sm:gap-4", unavailable && "opacity-90")}
    >
      <Link
        href={bookPath(book.id)}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          "relative aspect-[2/3] shrink-0 self-start overflow-hidden rounded-md border bg-muted",
          thumb,
        )}
      >
        <Image
          src={book.coverUrl}
          alt=""
          fill
          sizes={compact ? "56px" : "(min-width: 640px) 96px, 80px"}
          className="object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base leading-snug font-semibold text-pretty">
              <Link
                href={bookPath(book.id)}
                onClick={onNavigate}
                className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {book.title}
              </Link>
            </h3>
            <p className="truncate text-sm text-muted-foreground">
              {book.author} · <span className="capitalize">{book.format}</span>
            </p>
          </div>
          {!unavailable && (
            <p
              className="shrink-0 text-base font-semibold"
              aria-label={`Line total ${formatCents(line.lineCents)}`}
            >
              {formatCents(line.lineCents)}
            </p>
          )}
        </div>

        {unavailable ? (
          <p className="text-sm font-medium text-destructive">
            Out of stock. It isn&apos;t included in your total.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {formatCents(line.unitCents)} each
            </p>
            {line.adjusted && (
              <p className="text-sm font-medium text-destructive">
                Only {line.maxQuantity} left, so we lowered the quantity.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <QuantityStepper
                value={line.effectiveQuantity}
                max={line.maxQuantity}
                label={book.title}
                onChange={(q) => setQuantity(line.bookId, q, line.maxQuantity)}
              />
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="h-10 px-2.5 text-muted-foreground"
                onClick={remove}
                aria-label={`Remove ${book.title} from cart`}
              >
                <Trash2 aria-hidden="true" /> Remove
              </Button>
            </div>
          </>
        )}

        {unavailable && (
          <div>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="h-10 px-2.5 text-muted-foreground"
              onClick={remove}
              aria-label={`Remove ${book.title} from cart`}
            >
              <Trash2 aria-hidden="true" /> Remove
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
