import { bookListQuerySchema } from "../types/book-query";

/** Multi-value params may be repeated (`?genre=a&genre=b`) or comma-separated. */
const MULTI_VALUE_KEYS = ["genre", "format"] as const;

/**
 * Converts URLSearchParams into the raw object expected by
 * `bookListQuerySchema`. Empty values are dropped.
 */
export function parseBookListSearchParams(searchParams: URLSearchParams) {
  const raw: Record<string, string | string[]> = {};

  for (const key of new Set(searchParams.keys())) {
    if ((MULTI_VALUE_KEYS as readonly string[]).includes(key)) {
      const values = searchParams
        .getAll(key)
        .flatMap((v) => v.split(","))
        .map((v) => v.trim())
        .filter(Boolean);
      if (values.length) raw[key] = values;
    } else {
      const value = searchParams.get(key)?.trim();
      if (value) raw[key] = value;
    }
  }

  return bookListQuerySchema.safeParse(raw);
}
