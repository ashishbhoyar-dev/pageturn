"use client";

import Image from "next/image";
import Link from "next/link";
import { bookPath } from "@/features/catalog/client";
import { formatCents } from "@/lib/format";
import {
  CARD_BRAND_LABELS,
  countryLabel,
  regionLabel,
} from "../lib/order-labels";
import type { Order } from "../lib/order-schema";

/** Items, totals, address and payment of one order (read-only). */
export function OrderDetails({
  order,
  headingLevel = "h2",
}: {
  order: Order;
  headingLevel?: "h2" | "h3";
}) {
  const H = headingLevel;
  const { shipping, payment } = order;
  const placeLine = [shipping.city, shipping.state, shipping.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby={`items-${order.id}`}>
        <H id={`items-${order.id}`} className="mb-3 text-lg font-semibold">
          Items
        </H>
        <ul className="divide-y border-y">
          {order.lines.map((line) => (
            <li key={line.bookId} className="flex gap-3 py-3">
              <Link
                href={bookPath(line.bookId)}
                tabIndex={-1}
                aria-hidden="true"
                className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded border bg-muted"
              >
                <Image
                  src={line.coverUrl}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-pretty">
                  <Link
                    href={bookPath(line.bookId)}
                    className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {line.title}
                  </Link>
                </p>
                <p className="text-sm text-muted-foreground">
                  {line.author} ·{" "}
                  <span className="capitalize">{line.format}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Qty {line.quantity} · {formatCents(line.unitCents)} each
                </p>
              </div>
              <p className="shrink-0 font-medium">
                {formatCents(line.lineCents)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-6">
        <section aria-labelledby={`totals-${order.id}`}>
          <H id={`totals-${order.id}`} className="mb-3 text-lg font-semibold">
            Totals
          </H>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd>{formatCents(order.subtotalCents)}</dd>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between gap-4 text-emerald-700 dark:text-emerald-400">
                <dt>
                  Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                </dt>
                <dd>−{formatCents(order.discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt>Shipping ({regionLabel(order.region)})</dt>
              <dd>
                {order.shippingCents > 0
                  ? formatCents(order.shippingCents)
                  : "Free"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd data-testid="order-total">{formatCents(order.totalCents)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby={`ship-${order.id}`}>
          <H id={`ship-${order.id}`} className="mb-2 text-lg font-semibold">
            Shipping address
          </H>
          <address className="text-sm leading-relaxed not-italic">
            {shipping.fullName}
            <br />
            {shipping.line1}
            <br />
            {shipping.line2 && (
              <>
                {shipping.line2}
                <br />
              </>
            )}
            {placeLine}
            <br />
            {countryLabel(shipping.country)}
          </address>
          {shipping.note && (
            <p className="mt-2 text-sm text-muted-foreground">
              Note: {shipping.note}
            </p>
          )}
        </section>

        <section aria-labelledby={`pay-${order.id}`}>
          <H id={`pay-${order.id}`} className="mb-2 text-lg font-semibold">
            Payment
          </H>
          <p className="text-sm">
            {CARD_BRAND_LABELS[payment.brand]} ending in {payment.last4}
          </p>
          <p className="text-sm text-muted-foreground">
            Demo order: no payment was taken.
          </p>
        </section>
      </div>
    </div>
  );
}
