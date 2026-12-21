export interface Review {
  id: string;
  bookId: string;
  /** Display name of the reviewer. */
  author: string;
  /** Whole stars, 1 to 5. */
  rating: number;
  title: string;
  body: string;
  /** ISO date, `YYYY-MM-DD`. */
  date: string;
}
