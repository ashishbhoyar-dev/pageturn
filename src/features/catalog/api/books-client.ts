import type { Book } from "../types/book";
import type { BookListParams, BookListResponse } from "../types/book-query";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new ApiError(body?.error ?? "Request failed", res.status);
  }
  return (await res.json()) as T;
}

export function toSearchParams(params: BookListParams): URLSearchParams {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.collection) sp.set("collection", params.collection);
  if (params.genre?.length) sp.set("genre", params.genre.join(","));
  if (params.format?.length) sp.set("format", params.format.join(","));
  if (params.minPrice !== undefined)
    sp.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined)
    sp.set("maxPrice", String(params.maxPrice));
  if (params.minRating !== undefined) {
    sp.set("minRating", String(params.minRating));
  }
  if (params.inStock !== undefined) sp.set("inStock", String(params.inStock));
  if (params.sort) sp.set("sort", params.sort);
  if (params.page !== undefined) sp.set("page", String(params.page));
  if (params.pageSize !== undefined) {
    sp.set("pageSize", String(params.pageSize));
  }
  return sp;
}

export function fetchBooks(
  params: BookListParams = {},
  signal?: AbortSignal,
): Promise<BookListResponse> {
  const qs = toSearchParams(params).toString();
  return getJson<BookListResponse>(`/api/books${qs ? `?${qs}` : ""}`, signal);
}

export function fetchBook(id: string, signal?: AbortSignal): Promise<Book> {
  return getJson<Book>(`/api/books/${encodeURIComponent(id)}`, signal);
}
