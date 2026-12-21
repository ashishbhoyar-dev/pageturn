// Public (client-safe) API of the catalog feature.
// Server-only code (mock data, repository) is exported from "./server".
export { GENRES, FORMATS } from "./types/book";
export type { Book, BookFormat, Genre } from "./types/book";
export { BOOK_SORTS } from "./types/book-query";
export type {
  BookListParams,
  BookListResponse,
  BookSort,
} from "./types/book-query";
export { ApiError, fetchBook, fetchBooks } from "./api/books-client";
export { bookKeys } from "./api/book-keys";
export { useBook, useBooks } from "./hooks/use-books";
