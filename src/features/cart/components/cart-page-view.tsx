"use client";

import { RotateCw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCartView } from "../hooks/use-cart-view";
import { useCartStore } from "../store/cart-store";
import { CartLineItem } from "./cart-line-item";
import { OrderSummary } from "./order-summary";

// Sized like EmptyCart so the footer doesn't jump when the cart hydrates. The
// text is visible from the first paint (the cart lives in localStorage, so the
// server can't render the real content), and is at least as large as the
// empty-state text so that text stays the page's largest contentful paint.
function CartSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex h-[282px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center"
    >
      <p className="text-lg font-semibold">Loading your cart…</p>
      <p className="max-w-sm text-muted-foreground">
        Checking your saved books, their current prices and how many are in
        stock. This only takes a moment.
      </p>
    </div>
  );
}

export function EmptyCart() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <ShoppingBag
        aria-hidden="true"
        className="size-10 text-muted-foreground"
      />
      <h2 className="text-lg font-semibold">Your cart is empty</h2>
      <p className="max-w-sm text-muted-foreground">
        Browse the catalog and add a few books you&apos;d like to read.
      </p>
      <Link
        href="/catalog"
        className={cn(buttonVariants({ size: "lg" }), "mt-2 h-10 px-4")}
      >
        Browse books
      </Link>
    </div>
  );
}

export function CartPageView() {
  const view = useCartView();
  const clear = useCartStore((s) => s.clear);
  const [announcement, setAnnouncement] = useState("");

  if (!view.hydrated) return <CartSkeleton />;
  if (view.lines.length === 0) {
    return (
      <>
        <EmptyCart />
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </>
    );
  }

  const unbuyable = view.lines.filter(
    (l) => l.status === "out-of-stock" || l.status === "unavailable",
  ).length;
  const canCheckout =
    view.totals.itemCount > 0 && !view.isLoading && !view.hasError;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
      <section aria-label="Items in your cart" className="min-w-0">
        {view.hasError && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm"
          >
            <p>
              Some items couldn&apos;t be loaded, so the total is incomplete.
            </p>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-9 px-3"
              onClick={view.refetch}
            >
              <RotateCw aria-hidden="true" /> Try again
            </Button>
          </div>
        )}
        {unbuyable > 0 && (
          <p
            role="status"
            className="mb-4 rounded-lg border bg-muted/50 p-3 text-sm"
          >
            {unbuyable === 1
              ? "One item can't be purchased right now and isn't in your total."
              : `${unbuyable} items can't be purchased right now and aren't in your total.`}
          </p>
        )}
        <ul className="divide-y border-y">
          {view.lines.map((line) => (
            <li key={line.bookId}>
              <CartLineItem
                line={line}
                onRemove={(title) =>
                  setAnnouncement(`${title} removed from cart.`)
                }
                onRetry={view.refetch}
              />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/catalog"
            className="-mx-2 inline-flex min-h-10 items-center rounded-md px-2 text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Continue shopping
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="h-10 px-3 text-muted-foreground"
            onClick={() => {
              clear();
              setAnnouncement("Cart cleared.");
            }}
          >
            Clear cart
          </Button>
        </div>
      </section>

      <aside aria-label="Order summary" className="lg:sticky lg:top-28">
        <OrderSummary view={view}>
          {canCheckout ? (
            <Link
              href="/checkout"
              className={cn(buttonVariants({ size: "lg" }), "h-11 w-full")}
            >
              Checkout
            </Link>
          ) : (
            <Button type="button" size="lg" className="h-11 w-full" disabled>
              Checkout
            </Button>
          )}
        </OrderSummary>
      </aside>

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
