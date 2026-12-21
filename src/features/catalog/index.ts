// Public (client-safe) API of the catalog feature.
// Server-only code (mock data, repository) is exported from "./server".
export { GENRES, FORMATS } from "./types/book";
export type { Book, BookFormat, Genre } from "./types/book";
export { BOOK_SORTS, COLLECTIONS } from "./types/book-query";
export type {
  BookListParams,
  BookListResponse,
  BookSort,
  Collection,
} from "./types/book-query";
export { ApiError, fetchBook, fetchBooks } from "./api/books-client";
export { bookKeys } from "./api/book-keys";
export { useBook, useBooks } from "./hooks/use-books";
export { CatalogView } from "./components/catalog-view";
export { CatalogViewFallback } from "./components/catalog-view-fallback";
export { BookCard } from "./components/book-card";
export { BookCardSkeleton } from "./components/book-card-skeleton";
export { StarRating } from "./components/star-rating";
export { BookBreadcrumb, BookDetail } from "./components/book-detail";
export { RelatedBooks } from "./components/related-books";
export { bookPath } from "./lib/book-path";
export { buildBookJsonLd, serializeJsonLd } from "./lib/book-json-ld";
