"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchBook, fetchBooks } from "../api/books-client";
import { bookKeys } from "../api/book-keys";
import type { BookListParams } from "../types/book-query";

/** Paginated/filtered book list. Keeps the previous page while loading the next. */
export function useBooks(params: BookListParams = {}) {
  return useQuery({
    queryKey: bookKeys.list(params),
    queryFn: ({ signal }) => fetchBooks(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** A single book by id. Pass `undefined` to disable the query. */
export function useBook(id: string | undefined) {
  return useQuery({
    queryKey: bookKeys.detail(id ?? ""),
    queryFn: ({ signal }) => fetchBook(id as string, signal),
    enabled: Boolean(id),
  });
}
