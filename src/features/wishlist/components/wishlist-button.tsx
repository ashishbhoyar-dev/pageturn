"use client";

import { Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ToggleResult } from "../lib/wishlist-logic";
import { useWishlistStore } from "../store/wishlist-store";

interface WishlistButtonProps {
  book: { id: string; title: string };
  className?: string;
  /** Show the words next to the heart (detail page) instead of the icon alone. */
  showLabel?: boolean;
}

const FEEDBACK_MS = 3000;

/** Heart toggle that saves a book to, or removes it from, the wishlist. */
export function WishlistButton({
  book,
  className,
  showLabel = false,
}: WishlistButtonProps) {
  const saved = useWishlistStore((s) => s.ids.includes(book.id));
  const toggle = useWishlistStore((s) => s.toggle);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick() {
    const result: ToggleResult = toggle(book.id);
    setMessage(
      result === "added"
        ? `${book.title} saved to your wishlist.`
        : result === "removed"
          ? `${book.title} removed from your wishlist.`
          : "Your wishlist is full. Remove a book to save another.",
    );
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), FEEDBACK_MS);
  }

  return (
    <>
      <Button
        type="button"
        variant={showLabel ? "outline" : "ghost"}
        size={showLabel ? "lg" : "icon-lg"}
        className={cn(showLabel ? "h-11 px-4" : "size-10", className)}
        aria-pressed={saved}
        aria-label={showLabel ? undefined : `Save ${book.title} to wishlist`}
        onClick={handleClick}
      >
        <Heart
          aria-hidden="true"
          className={cn(saved && "fill-current text-primary")}
        />
        {showLabel && (saved ? "Saved to wishlist" : "Save to wishlist")}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </>
  );
}
