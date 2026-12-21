import type { Book, BookFormat } from "../types/book";
import { GENRE_LABELS } from "./catalog-params";
import { bookPath } from "./book-path";

/** The fields of a review that structured data needs (kept structural to avoid a feature cycle). */
export interface JsonLdReview {
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
}

const BOOK_FORMAT: Record<BookFormat, string> = {
  hardcover: "https://schema.org/Hardcover",
  paperback: "https://schema.org/Paperback",
  ebook: "https://schema.org/EBook",
  audiobook: "https://schema.org/AudiobookFormat",
};

/** schema.org `Book` for a detail page; https://schema.org/Book */
export function buildBookJsonLd(
  book: Book,
  reviews: readonly JsonLdReview[],
  siteUrl: string,
) {
  const url = new URL(bookPath(book.id), siteUrl).toString();

  return {
    "@context": "https://schema.org",
    "@type": "Book",
    "@id": url,
    url,
    name: book.title,
    author: { "@type": "Person", name: book.author },
    isbn: book.isbn,
    bookFormat: BOOK_FORMAT[book.format],
    genre: GENRE_LABELS[book.genre],
    description: book.description,
    image: book.coverUrl,
    inLanguage: "en",
    ...(reviews.length > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: book.rating,
        bestRating: 5,
        worstRating: 1,
        reviewCount: reviews.length,
      },
      review: reviews.map((review) => ({
        "@type": "Review",
        author: { "@type": "Person", name: review.author },
        datePublished: review.date,
        name: review.title,
        reviewBody: review.body,
        reviewRating: {
          "@type": "Rating",
          ratingValue: review.rating,
          bestRating: 5,
          worstRating: 1,
        },
      })),
    }),
    offers: {
      "@type": "Offer",
      url,
      price: book.price.toFixed(2),
      priceCurrency: "USD",
      itemCondition: "https://schema.org/NewCondition",
      availability:
        book.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };
}

/**
 * Serializes JSON-LD for an inline `<script>`. `<` is escaped so text such as
 * `</script>` in data can never close the tag early.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
