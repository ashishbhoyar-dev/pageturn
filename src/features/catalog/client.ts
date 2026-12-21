// Data-access subset of the catalog feature (no components). Cart imports this
// instead of the main index, because BookCard (exported there) imports cart.
export { ApiError, fetchBook, fetchBooks } from "./api/books-client";
export { bookKeys } from "./api/book-keys";
export type { Book } from "./types/book";
export { bookPath } from "./lib/book-path";
