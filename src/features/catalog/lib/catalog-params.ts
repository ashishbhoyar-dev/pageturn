import { FORMATS, GENRES, type BookFormat, type Genre } from "../types/book";
import {
  BOOK_SORTS,
  DEFAULT_PAGE_SIZE,
  type BookListParams,
  type BookSort,
} from "../types/book-query";

/**
 * URL <-> catalog state. The URL is user-controlled, so parsing is lenient:
 * anything invalid is dropped (never an error), and `toCatalogQuery` always
 * emits the canonical form so equal states produce equal URLs.
 */

export const CATALOG_PATH = "/catalog";
export const CATALOG_PAGE_SIZE = DEFAULT_PAGE_SIZE;
export const DEFAULT_SORT: BookSort = "title-asc";
export const MAX_QUERY_LENGTH = 100;
export const MAX_PRICE = 10_000;
/** Minimum-rating choices offered by the UI; other values in the URL are ignored. */
export const RATING_OPTIONS = [4.5, 4, 3.5, 3] as const;

export const GENRE_LABELS: Record<Genre, string> = {
  fiction: "Fiction",
  mystery: "Mystery",
  "science-fiction": "Science Fiction",
  fantasy: "Fantasy",
  romance: "Romance",
  history: "History",
  science: "Science",
  biography: "Biography",
};

export const FORMAT_LABELS: Record<BookFormat, string> = {
  hardcover: "Hardcover",
  paperback: "Paperback",
  ebook: "E-book",
  audiobook: "Audiobook",
};

export const SORT_LABELS: Record<BookSort, string> = {
  "title-asc": "Title: A to Z",
  "title-desc": "Title: Z to A",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "rating-desc": "Rating: high to low",
};

export interface CatalogParams {
  /** Search text; empty string when none. */
  q: string;
  genre: Genre[];
  format: BookFormat[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort: BookSort;
  /** 1-based. */
  page: number;
}

export const EMPTY_CATALOG_PARAMS: CatalogParams = {
  q: "",
  genre: [],
  format: [],
  sort: DEFAULT_SORT,
  page: 1,
};

/** Minimal read interface shared by `URLSearchParams` and Next's readonly variant. */
interface ParamSource {
  get(name: string): string | null;
  getAll(name: string): string[];
}

function parseList<T extends string>(
  source: ParamSource,
  key: string,
  allowed: readonly T[],
): T[] {
  const found = new Set<string>();
  for (const raw of source.getAll(key)) {
    for (const part of raw.split(",")) found.add(part.trim());
  }
  // Canonical order (the order of `allowed`) keeps URLs and query keys stable.
  return allowed.filter((value) => found.has(value));
}

/** Parses a user-entered price; `undefined` for blank or invalid input. */
export function parsePrice(raw: string | null | undefined): number | undefined {
  if (raw == null || raw.trim() === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) return undefined;
  return Math.round(n * 100) / 100;
}

function parseRating(raw: string | null): number | undefined {
  if (raw == null) return undefined;
  const n = Number(raw);
  return RATING_OPTIONS.find((option) => option === n);
}

function parsePage(raw: string | null): number {
  if (raw == null || !/^\d{1,6}$/.test(raw)) return 1;
  return Math.max(1, Number(raw));
}

export function normalizeQuery(raw: string): string {
  return raw.trim().slice(0, MAX_QUERY_LENGTH);
}

export function parseCatalogParams(source: ParamSource): CatalogParams {
  let minPrice = parsePrice(source.get("minPrice"));
  let maxPrice = parsePrice(source.get("maxPrice"));
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sort = BOOK_SORTS.find((s) => s === source.get("sort")) ?? DEFAULT_SORT;

  return {
    q: normalizeQuery(source.get("q") ?? ""),
    genre: parseList(source, "genre", GENRES),
    format: parseList(source, "format", FORMATS),
    minPrice,
    maxPrice,
    minRating: parseRating(source.get("minRating")),
    sort,
    page: parsePage(source.get("page")),
  };
}

/** Canonical query string (without `?`); defaults are omitted. */
export function toCatalogQuery(params: CatalogParams): string {
  const sp = new URLSearchParams();
  const q = normalizeQuery(params.q);
  if (q) sp.set("q", q);
  if (params.genre.length) sp.set("genre", params.genre.join(","));
  if (params.format.length) sp.set("format", params.format.join(","));
  if (params.minPrice !== undefined) {
    sp.set("minPrice", String(params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    sp.set("maxPrice", String(params.maxPrice));
  }
  if (params.minRating !== undefined) {
    sp.set("minRating", String(params.minRating));
  }
  if (params.sort !== DEFAULT_SORT) sp.set("sort", params.sort);
  if (params.page > 1) sp.set("page", String(params.page));
  return sp.toString().replace(/%2C/gi, ",");
}

/** Converts URL state into the API request. */
export function toListParams(params: CatalogParams): BookListParams {
  return {
    q: params.q || undefined,
    genre: params.genre.length ? params.genre : undefined,
    format: params.format.length ? params.format : undefined,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    minRating: params.minRating,
    sort: params.sort,
    page: params.page,
    pageSize: CATALOG_PAGE_SIZE,
  };
}

/** Number of active sidebar filters (search text and sort are not counted). */
export function countActiveFilters(params: CatalogParams): number {
  return (
    params.genre.length +
    params.format.length +
    (params.minPrice !== undefined || params.maxPrice !== undefined ? 1 : 0) +
    (params.minRating !== undefined ? 1 : 0)
  );
}

export function hasCriteria(params: CatalogParams): boolean {
  return params.q !== "" || countActiveFilters(params) > 0;
}
