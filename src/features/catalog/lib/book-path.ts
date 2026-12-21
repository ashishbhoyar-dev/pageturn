/** URL of a book's detail page. Ids are our own (`bk-001`), but encode anyway. */
export function bookPath(id: string): string {
  return `/books/${encodeURIComponent(id)}`;
}
