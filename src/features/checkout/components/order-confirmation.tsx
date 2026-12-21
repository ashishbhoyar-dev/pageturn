"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderDetails, useOrdersStore } from "@/features/orders";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

/**
 * Shown after an order is placed. There is no server-side order storage yet,
 * so the order is read from this browser's saved orders; opening the link on
 * another device finds nothing, and the page says so.
 */
export function OrderConfirmation({ orderId }: { orderId: string }) {
  const hydrated = useOrdersStore((s) => s.hydrated);
  const order = useOrdersStore((s) => s.orders.find((o) => o.id === orderId));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const found = order !== undefined;

  useEffect(() => {
    if (found) headingRef.current?.focus();
  }, [found]);

  if (!hydrated && !order) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-64 rounded-xl" />
        <span className="sr-only" role="status">
          Loading your order…
        </span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
        <h1 className="text-lg font-semibold">
          We couldn&apos;t find that order
        </h1>
        <p className="max-w-md text-muted-foreground">
          Orders are saved in the browser you used to place them, so it
          isn&apos;t available here. If you just placed it, it may have been
          cleared.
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

  const firstName = order.shipping.fullName.split(/\s+/)[0];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:p-6">
        <CheckCircle2
          aria-hidden="true"
          className="size-9 text-emerald-600 dark:text-emerald-400"
        />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-headline outline-none"
        >
          Thank you, {firstName}!
        </h1>
        <p>
          Your order{" "}
          <strong data-testid="order-number" className="font-mono">
            {order.number}
          </strong>{" "}
          is confirmed.
        </p>
        <p className="text-sm text-muted-foreground">
          Placed on {formatDate(order.createdAt.slice(0, 10))}. This is a demo
          store: no email is sent, no card was charged and nothing will be
          shipped.
        </p>
        <div className="mt-1 flex flex-wrap gap-3">
          <Link
            href="/catalog"
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}
          >
            Continue shopping
          </Link>
        </div>
      </header>

      <OrderDetails order={order} />
    </div>
  );
}
