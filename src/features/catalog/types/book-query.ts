import { z } from "zod";
import type { Book, BookFormat, Genre } from "./book";
import { FORMATS, GENRES } from "./book";

export const BOOK_SORTS = [
  "title-asc",
  "title-desc",
  "price-asc",
  "price-desc",
  "rating-desc",
] as const;

export type BookSort = (typeof BOOK_SORTS)[number];

/** Curated, editorially ordered groups (see `data/collections.ts`). */
export const COLLECTIONS = ["featured", "new-arrivals", "bestsellers"] as const;

export type Collection = (typeof COLLECTIONS)[number];

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

/** Validates the (string-valued) query parameters of `GET /api/books`. */
export const bookListQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    collection: z.enum(COLLECTIONS).optional(),
    genre: z.array(z.enum(GENRES)).optional(),
    format: z.array(z.enum(FORMATS)).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    inStock: z
      .enum(["true", "false"])
      .transform((v) => v === "true")
      .optional(),
    // No default here: a collection keeps its curated order unless a sort is
    // requested; everything else falls back to "title-asc" in the repository.
    sort: z.enum(BOOK_SORTS).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_SIZE)
      .default(DEFAULT_PAGE_SIZE),
  })
  .refine(
    (v) =>
      v.minPrice === undefined ||
      v.maxPrice === undefined ||
      v.minPrice <= v.maxPrice,
    { message: "minPrice must be <= maxPrice", path: ["minPrice"] },
  );

/** Validated query with defaults applied (server side). */
export type BookListQuery = z.infer<typeof bookListQuerySchema>;

/** Query accepted by the client; every field is optional. */
export interface BookListParams {
  q?: string;
  collection?: Collection;
  genre?: Genre[];
  format?: BookFormat[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  sort?: BookSort;
  page?: number;
  pageSize?: number;
}

export interface BookListResponse {
  items: Book[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
