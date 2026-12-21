import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  /** 0 to 5; fractions are shown as partially filled stars. */
  rating: number;
  className?: string;
}

const STARS = [0, 1, 2, 3, 4];

function Stars({ className }: { className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} aria-hidden="true">
      {STARS.map((i) => (
        <Star key={i} className="size-4 shrink-0" />
      ))}
    </span>
  );
}

export function StarRating({ rating, className }: StarRatingProps) {
  const clamped = Math.min(5, Math.max(0, rating));

  return (
    <span
      role="img"
      aria-label={`Rated ${clamped.toFixed(1)} out of 5`}
      className={cn("relative inline-flex", className)}
    >
      <Stars className="text-muted-foreground/40" />
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${(clamped / 5) * 100}%` }}
      >
        <Stars className="text-amber-500 [&_svg]:fill-current" />
      </span>
    </span>
  );
}
