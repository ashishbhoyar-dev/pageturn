import { books } from "../data/books";
import { collectionIds } from "../data/collections";
import type { Book } from "../types/book";
import type {
  BookListQuery,
  BookListResponse,
  BookSort,
} from "../types/book-query";

const comparators: Record<BookSort, (a: Book, b: Book) => number> = {
  "title-asc": (a, b) => a.title.localeCompare(b.title),
  "title-desc": (a, b) => b.title.localeCompare(a.title),
  "price-asc": (a, b) => a.price - b.price || a.title.localeCompare(b.title),
  "price-desc": (a, b) => b.price - a.price || a.title.localeCompare(b.title),
  "rating-desc": (a, b) =>
    b.rating - a.rating || a.title.localeCompare(b.title),
};

export function getBookById(id: string): Book | undefined {
  return books.find((book) => book.id === id);
}

export function getAllBookIds(): string[] {
  return books.map((book) => book.id);
}

/**
 * Other books in the same genre, best rated first. Falls back to the best
 * rated books overall when a genre has fewer than `limit` other titles.
 */
export function getRelatedBooks(book: Book, limit = 4): Book[] {
  const byRating = (a: Book, b: Book) =>
    b.rating - a.rating || a.title.localeCompare(b.title);
  const others = books.filter((other) => other.id !== book.id);
  const sameGenre = others.filter((other) => other.genre === book.genre);
  const rest = others.filter((other) => other.genre !== book.genre);
  return [...sameGenre.sort(byRating), ...rest.sort(byRating)].slice(0, limit);
}

export function queryBooks(query: BookListQuery): BookListResponse {
  const needle = query.q?.toLowerCase();
  const curated = query.collection
    ? collectionIds[query.collection]
    : undefined;

  const filtered = books.filter((book) => {
    if (curated && !curated.includes(book.id)) return false;
    if (
      needle &&
      !`${book.title} ${book.author} ${book.isbn}`
        .toLowerCase()
        .includes(needle)
    ) {
      return false;
    }
    if (query.genre?.length && !query.genre.includes(book.genre)) return false;
    if (query.format?.length && !query.format.includes(book.format)) {
      return false;
    }
    if (query.minPrice !== undefined && book.price < query.minPrice) {
      return false;
    }
    if (query.maxPrice !== undefined && book.price > query.maxPrice) {
      return false;
    }
    if (query.minRating !== undefined && book.rating < query.minRating) {
      return false;
    }
    if (query.inStock !== undefined && book.stock > 0 !== query.inStock) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort(
    curated && !query.sort
      ? (a, b) => curated.indexOf(a.id) - curated.indexOf(b.id)
      : comparators[query.sort ?? "title-asc"],
  );

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const start = (query.page - 1) * query.pageSize;

  return {
    items: sorted.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages,
  };
}
