import { StarRating } from "@/features/catalog";
import { formatDate } from "@/lib/format";
import type { Review } from "../types/review";

interface ReviewListProps {
  reviews: readonly Review[];
  /** Average rating shown in the summary (the book's rating). */
  rating: number;
  headingId: string;
}

export function ReviewList({ reviews, rating, headingId }: ReviewListProps) {
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id={headingId} className="text-headline">
          Reader reviews
        </h2>
        {reviews.length > 0 && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <StarRating rating={rating} />
            <span>
              {rating.toFixed(1)} average from {reviews.length}{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </span>
          </p>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          No reviews yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <article className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StarRating rating={review.rating} />
                  <h3 className="text-base font-semibold">{review.title}</h3>
                </div>
                <p className="text-pretty">{review.body}</p>
                <p className="text-sm text-muted-foreground">
                  {review.author} ·{" "}
                  <time dateTime={review.date}>{formatDate(review.date)}</time>
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
