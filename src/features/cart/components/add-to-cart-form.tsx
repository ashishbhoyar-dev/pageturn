"use client";

import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addToCart,
  MAX_LINE_QUANTITY,
  type AddToCartResult,
} from "../store/cart-store";

interface AddToCartFormProps {
  book: { id: string; title: string; stock: number };
}

/** Parses typed quantity; anything unusable becomes 1, then it is clamped to `max`. */
function clampQuantity(raw: string, max: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, max);
}

const FEEDBACK_MS = 4000;

/** Quantity selector plus add-to-cart for the detail page. */
export function AddToCartForm({ book }: AddToCartFormProps) {
  const max = Math.min(MAX_LINE_QUANTITY, Math.max(0, book.stock));
  const inputId = useId();
  const [text, setText] = useState("1");
  const [feedback, setFeedback] = useState<{
    result: AddToCartResult;
    quantity: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (max === 0) {
    return (
      <Button type="button" size="lg" className="h-11 w-full" disabled>
        Out of stock
      </Button>
    );
  }

  const quantity = clampQuantity(text, max);
  const step = (delta: number) =>
    setText(String(clampQuantity(String(quantity + delta), max)));

  function handleAdd() {
    const result = addToCart(book, quantity);
    setFeedback({ result, quantity });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFeedback(null), FEEDBACK_MS);
  }

  const message =
    feedback?.result === "added"
      ? `${feedback.quantity} ${feedback.quantity === 1 ? "copy" : "copies"} of ${book.title} added to cart.`
      : feedback?.result === "limit"
        ? `You already have the maximum of ${max} in your cart.`
        : "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-medium">
            Quantity
          </label>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              className="size-11"
              onClick={() => step(-1)}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus aria-hidden="true" />
            </Button>
            <Input
              id={inputId}
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setText(String(quantity))}
              className="h-11 w-16 [appearance:textfield] text-center [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              className="size-11"
              onClick={() => step(1)}
              disabled={quantity >= max}
              aria-label="Increase quantity"
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          className="h-11 min-w-44 flex-1 px-5 sm:flex-none"
          onClick={handleAdd}
        >
          {feedback?.result === "added" ? (
            <>
              <Check aria-hidden="true" /> Added to cart
            </>
          ) : (
            <>
              <ShoppingCart aria-hidden="true" /> Add to cart
            </>
          )}
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Up to {max} per order.
        {feedback?.result === "added" && (
          <>
            {" "}
            <Link href="/cart" className="font-medium text-primary underline">
              View cart
            </Link>
          </>
        )}
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </div>
  );
}
