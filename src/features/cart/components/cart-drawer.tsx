"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartCount } from "../hooks/use-cart-count";
import { useCartView } from "../hooks/use-cart-view";
import { CartLineItem } from "./cart-line-item";
import { EmptyCart } from "./cart-page-view";

const triggerClass = cn(
  buttonVariants({ variant: "ghost", size: "icon-lg" }),
  "relative size-10",
);

function CartBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] leading-none font-semibold text-primary-foreground"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function DrawerBody({ onNavigate }: { onNavigate: () => void }) {
  const view = useCartView();
  const [announcement, setAnnouncement] = useState("");

  if (!view.hydrated) {
    return <p className="px-4 text-sm text-muted-foreground">Loading…</p>;
  }
  if (view.lines.length === 0) {
    return (
      <div className="px-4">
        <EmptyCart />
      </div>
    );
  }

  return (
    <>
      <ul className="flex-1 divide-y overflow-y-auto border-y px-4">
        {view.lines.map((line) => (
          <li key={line.bookId}>
            <CartLineItem
              line={line}
              compact
              onNavigate={onNavigate}
              onRemove={(title) =>
                setAnnouncement(`${title} removed from cart.`)
              }
              onRetry={view.refetch}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <p className="flex justify-between text-base font-semibold">
          <span>Subtotal</span>
          <span data-testid="drawer-subtotal">
            {formatCents(view.totals.subtotalCents - view.totals.discountCents)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          Shipping, promo codes and taxes are finalised on the cart page and at
          checkout.
        </p>
        <SheetClose
          render={
            <Link
              href="/cart"
              className={cn(buttonVariants({ size: "lg" }), "h-11 w-full")}
            />
          }
        >
          View cart
        </SheetClose>
        <SheetClose
          render={
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 w-full"
            />
          }
        >
          Continue shopping
        </SheetClose>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

/** Header cart button. Opens a drawer; on /cart itself it is a plain link. */
export function CartDrawer() {
  // `usePathname` is runtime data on routes whose params aren't known at build
  // time (e.g. order confirmation), so it must sit inside a Suspense boundary.
  // The fallback is the same link the button degrades to.
  return (
    <Suspense
      fallback={
        <Link href="/cart" aria-label="Cart" className={triggerClass}>
          <ShoppingCart aria-hidden="true" />
        </Link>
      }
    >
      <CartDrawerButton />
    </Suspense>
  );
}

function CartDrawerButton() {
  const count = useCartCount();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const label = count === 1 ? "Cart, 1 item" : `Cart, ${count} items`;

  if (pathname === "/cart") {
    return (
      <Link
        href="/cart"
        aria-label={label}
        aria-current="page"
        className={triggerClass}
      >
        <ShoppingCart aria-hidden="true" />
        <CartBadge count={count} />
      </Link>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="relative size-10"
            aria-label={label}
          />
        }
      >
        <ShoppingCart aria-hidden="true" />
        <CartBadge count={count} />
      </SheetTrigger>
      <SheetContent
        side="right"
        className="data-[side=right]:w-[92%] data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b pr-14">
          <SheetTitle className="text-xl">Your cart</SheetTitle>
          <SheetDescription>
            {count === 0
              ? "Nothing here yet."
              : `${count} ${count === 1 ? "item" : "items"}`}
          </SheetDescription>
        </SheetHeader>
        <DrawerBody onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
