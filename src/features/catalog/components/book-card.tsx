import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/features/cart";
import { WishlistButton } from "@/features/wishlist";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { bookPath } from "../lib/book-path";
import type { Book } from "../types/book";
import { StarRating } from "./star-rating";

interface BookCardProps {
  book: Book;
  /** The whole card links here (the title is the accessible link). Defaults to the book's detail page. */
  href?: string;
  /** Pass `true` for covers that render above the fold. */
  priority?: boolean;
  /** `sizes` hint for the cover; override when the card width differs from the home grid. */
  sizes?: string;
  /** Heading level of the title: one below the heading of the surrounding section. */
  headingLevel?: "h2" | "h3";
  className?: string;
}

export function BookCard({
  book,
  href = bookPath(book.id),
  priority,
  sizes = "(min-width: 768px) 25vw, 50vw",
  headingLevel: Heading = "h3",
  className,
}: BookCardProps) {
  const title = (
    <Heading className="line-clamp-2 min-h-10 text-base leading-5 font-semibold">
      {href ? (
        <Link
          href={href}
          className="outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          {book.title}
        </Link>
      ) : (
        book.title
      )}
    </Heading>
  );

  return (
    <article
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        className,
      )}
    >
      <div className="relative aspect-[2/3] bg-muted">
        <Image
          src={book.coverUrl}
          alt={`Cover of ${book.title} by ${book.author}`}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover"
        />
        <div className="absolute top-1.5 right-1.5 z-10">
          <WishlistButton
            book={book}
            className="bg-background/80 backdrop-blur hover:bg-background"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {title}
        <p className="truncate text-sm text-muted-foreground">{book.author}</p>

        <div className="flex items-center gap-1.5">
          <StarRating rating={book.rating} />
          <span className="text-xs text-muted-foreground">
            {book.rating.toFixed(1)}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-1">
          <span className="text-base font-semibold">
            {formatPrice(book.price)}
          </span>
          <span className="text-xs text-muted-foreground capitalize">
            {book.format}
          </span>
        </div>

        <div className="relative z-10 mt-auto pt-2">
          <AddToCartButton book={book} />
        </div>
      </div>
    </article>
  );
}
