"use client";

import { ChevronDown, PackageOpen } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOrdersStore } from "../store/orders-store";
import { OrderDetails } from "./order-details";

function OrderHistorySkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-20 rounded-xl" />
      ))}
      <span className="sr-only" role="status">
        Loading your orders…
      </span>
    </div>
  );
}

function EmptyOrderHistory() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <PackageOpen
        aria-hidden="true"
        className="size-10 text-muted-foreground"
      />
      <h2 className="text-lg font-semibold">No orders yet</h2>
      <p className="max-w-sm text-muted-foreground">
        Orders you place in this browser will show up here.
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

/**
 * Orders placed in this browser, newest first. There is no server-side order
 * storage yet, so orders placed on other devices don't appear.
 */
export function OrderHistory() {
  const hydrated = useOrdersStore((s) => s.hydrated);
  const orders = useOrdersStore((s) => s.orders);

  if (!hydrated) return <OrderHistorySkeleton />;
  if (orders.length === 0) return <EmptyOrderHistory />;

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Orders are saved in this browser only, so ones placed on another device
        won&apos;t appear here.
      </p>
      <ul className="flex flex-col gap-3">
        {orders.map((order) => {
          const count = order.lines.reduce((n, l) => n + l.quantity, 0);
          return (
            <li key={order.id}>
              <details className="group rounded-xl border bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono font-semibold">
                      {order.number}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {formatDate(order.createdAt.slice(0, 10))} · {count}{" "}
                      {count === 1 ? "item" : "items"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize">
                      {order.status}
                    </span>
                    <span className="font-semibold">
                      {formatCents(order.totalCents)}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                    />
                  </span>
                </summary>
                <div className="border-t p-4">
                  <OrderDetails order={order} headingLevel="h3" />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}
