"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useWishlistStore } from "../store/wishlist-store";

/** Header link to the wishlist, with a count badge once books are saved. */
export function WishlistLink() {
  const count = useWishlistStore((s) => s.ids.length);
  const label = count === 1 ? "Wishlist, 1 book" : `Wishlist, ${count} books`;

  return (
    <Link
      href="/wishlist"
      aria-label={label}
      className="relative inline-flex size-10 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Heart aria-hidden="true" className="size-4" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] leading-none font-semibold text-primary-foreground"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
