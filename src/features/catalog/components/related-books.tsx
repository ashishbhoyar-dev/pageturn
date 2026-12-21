import type { Book } from "../types/book";
import { BookCard } from "./book-card";

interface RelatedBooksProps {
  books: readonly Book[];
  headingId: string;
}

export function RelatedBooks({ books, headingId }: RelatedBooksProps) {
  if (books.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
      <h2 id={headingId} className="text-headline">
        You might also like
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-6">
        {books.map((book) => (
          <li key={book.id}>
            <BookCard
              book={book}
              sizes="(min-width: 1280px) 304px, (min-width: 768px) 25vw, 50vw"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
