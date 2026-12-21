import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { FORMAT_LABELS, GENRE_LABELS } from "../lib/catalog-params";
import type { Book } from "../types/book";
import { StarRating } from "./star-rating";

interface BookDetailProps {
  book: Book;
  /** Purchase controls (quantity + add to cart), supplied by the page. */
  actions: React.ReactNode;
  /** Number of reviews, linked from the rating. */
  reviewCount: number;
  reviewsId: string;
}

function stockLabel(stock: number): { text: string; low: boolean } {
  if (stock <= 0) return { text: "Out of stock", low: true };
  if (stock <= 10) return { text: `Only ${stock} left in stock`, low: true };
  return { text: "In stock", low: false };
}

export function BookDetail({
  book,
  actions,
  reviewCount,
  reviewsId,
}: BookDetailProps) {
  const stock = stockLabel(book.stock);
  const genreHref = `/catalog?genre=${book.genre}`;

  return (
    <article className="grid gap-8 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14">
      <div className="mx-auto w-full max-w-72 md:max-w-none">
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border bg-muted">
          <Image
            src={book.coverUrl}
            alt={`Cover of ${book.title} by ${book.author}`}
            fill
            preload
            sizes="(min-width: 1024px) 384px, (min-width: 768px) 288px, 288px"
            className="object-cover"
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <header className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted-foreground">
            <Link
              href={genreHref}
              className="underline-offset-4 hover:underline"
            >
              {GENRE_LABELS[book.genre]}
            </Link>
          </p>
          <h1 className="text-display text-balance">{book.title}</h1>
          <p className="text-lg text-muted-foreground">
            by{" "}
            <span className="font-medium text-foreground">{book.author}</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <StarRating rating={book.rating} />
            <span className="text-sm text-muted-foreground">
              {book.rating.toFixed(1)} ·{" "}
              <a
                href={`#${reviewsId}`}
                className="underline underline-offset-4"
              >
                {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
              </a>
            </span>
          </p>
        </header>

        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-semibold">
            {formatPrice(book.price)}
          </span>
          <span
            className={
              stock.low
                ? "text-sm font-medium text-destructive"
                : "text-sm font-medium text-muted-foreground"
            }
          >
            {stock.text}
          </span>
        </p>

        {actions}

        <section
          aria-labelledby="about-heading"
          className="flex flex-col gap-2"
        >
          <h2 id="about-heading" className="text-lg font-semibold">
            About this book
          </h2>
          <p className="max-w-prose text-pretty">{book.description}</p>
        </section>

        <section aria-labelledby="details-heading">
          <h2 id="details-heading" className="mb-2 text-lg font-semibold">
            Details
          </h2>
          <dl className="grid max-w-prose grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Author</dt>
            <dd>{book.author}</dd>
            <dt className="text-muted-foreground">Format</dt>
            <dd>{FORMAT_LABELS[book.format]}</dd>
            <dt className="text-muted-foreground">Genre</dt>
            <dd>{GENRE_LABELS[book.genre]}</dd>
            <dt className="text-muted-foreground">ISBN-13</dt>
            <dd className="font-mono">{book.isbn}</dd>
          </dl>
        </section>
      </div>
    </article>
  );
}

/** Breadcrumb trail: Home > Browse books > Genre > Title. */
export function BookBreadcrumb({ book }: { book: Book }) {
  const items = [
    { label: "Home", href: "/" },
    { label: "Browse books", href: "/catalog" },
    { label: GENRE_LABELS[book.genre], href: `/catalog?genre=${book.genre}` },
  ];

  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item) => (
          <li key={item.href} className="flex items-center gap-2">
            <Link
              href={item.href}
              className="underline-offset-4 hover:underline"
            >
              {item.label}
            </Link>
            <span aria-hidden="true">/</span>
          </li>
        ))}
        <li aria-current="page" className="min-w-0 truncate text-foreground">
          {book.title}
        </li>
      </ol>
    </nav>
  );
}
