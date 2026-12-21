"use client";

import { Check, ShoppingCart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AddResult } from "../lib/cart-logic";
import { useCartStore } from "../store/cart-store";

interface AddToCartButtonProps {
  book: { id: string; title: string; stock: number };
  className?: string;
}

const FEEDBACK_MS = 1600;

export function AddToCartButton({ book, className }: AddToCartButtonProps) {
  const [feedback, setFeedback] = useState<AddResult | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const outOfStock = book.stock <= 0;
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick() {
    setFeedback(addItem(book));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS);
  }

  const message =
    feedback === "added"
      ? `${book.title} added to cart`
      : feedback === "limit"
        ? "Maximum quantity reached"
        : feedback === "cart-full"
          ? "Your cart is full"
          : "";

  // The accessible name must contain the visible text (WCAG 2.5.3), so the
  // title follows the visible words instead of splitting them.
  const label =
    feedback === "added"
      ? `Added to cart: ${book.title}`
      : feedback === "limit" || feedback === "cart-full"
        ? `Limit reached: ${book.title}`
        : `Add to cart: ${book.title}`;

  return (
    <>
      <Button
        type="button"
        size="lg"
        className={cn("h-10 w-full", className)}
        disabled={outOfStock}
        onClick={handleClick}
        aria-label={outOfStock ? undefined : label}
      >
        {outOfStock ? (
          "Out of stock"
        ) : feedback === "added" ? (
          <>
            <Check aria-hidden="true" /> Added
          </>
        ) : feedback === "limit" || feedback === "cart-full" ? (
          "Limit reached"
        ) : (
          <>
            <ShoppingCart aria-hidden="true" /> Add to cart
          </>
        )}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </>
  );
}
