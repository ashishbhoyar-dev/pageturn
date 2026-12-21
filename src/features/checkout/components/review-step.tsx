"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  CARD_BRAND_LABELS,
  detectCardBrand,
  digitsOnly,
  type PaymentInput,
  type ShippingInput,
} from "../lib/checkout-schema";
import { countryName, regionName } from "../lib/address-data";

export type ReviewNotice = { tone: "error" | "info"; message: string };

function Block({
  title,
  onEdit,
  editLabel,
  children,
}: {
  title: string;
  onEdit: () => void;
  editLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="-mr-2 h-10 px-3"
          onClick={onEdit}
          aria-label={editLabel}
        >
          Edit
        </Button>
      </div>
      {children}
    </section>
  );
}

/** Last look before placing the order. Shows the card masked, never in full. */
export function ReviewStep({
  shipping,
  payment,
  promoCode,
  canPlace,
  placing,
  notice,
  onEditShipping,
  onEditPayment,
  onPlace,
}: {
  shipping: ShippingInput;
  payment: PaymentInput;
  promoCode: string | null;
  canPlace: boolean;
  placing: boolean;
  notice: ReviewNotice | null;
  onEditShipping: () => void;
  onEditPayment: () => void;
  onPlace: () => void;
}) {
  const noticeRef = useRef<HTMLDivElement>(null);
  const digits = digitsOnly(payment.cardNumber);
  const brand = detectCardBrand(digits);
  const place = [
    shipping.city,
    regionName(shipping.country, shipping.state),
    shipping.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  return (
    <div className="flex flex-col gap-4">
      {notice && (
        <div
          ref={noticeRef}
          role={notice.tone === "error" ? "alert" : "status"}
          tabIndex={-1}
          className={
            notice.tone === "error"
              ? "rounded-lg border border-destructive/50 bg-destructive/5 p-3 text-sm font-medium text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              : "rounded-lg border bg-muted/60 p-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          }
        >
          {notice.message}
        </div>
      )}

      <Block
        title="Ship to"
        onEdit={onEditShipping}
        editLabel="Edit shipping details"
      >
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
          {place}
          <br />
          {countryName(shipping.country)}
        </address>
        <p className="mt-2 text-sm text-muted-foreground">
          {shipping.email}
          {shipping.phone ? ` · ${shipping.phone}` : ""}
        </p>
        {shipping.note && (
          <p className="mt-1 text-sm text-muted-foreground">
            Note: {shipping.note}
          </p>
        )}
      </Block>

      <Block
        title="Payment"
        onEdit={onEditPayment}
        editLabel="Edit payment details"
      >
        <p className="text-sm">
          {CARD_BRAND_LABELS[brand]} ending in {digits.slice(-4)}
        </p>
        <p className="text-sm text-muted-foreground">
          {payment.cardholder} · expires {payment.expiry}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Demo payment: no card is charged.
        </p>
      </Block>

      {promoCode && (
        <p className="text-sm">
          Promo code{" "}
          <span className="font-mono font-semibold">{promoCode}</span> is
          applied.
        </p>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full text-base"
          disabled={!canPlace || placing}
          aria-disabled={!canPlace || placing}
          onClick={onPlace}
        >
          {placing ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" /> Placing
              your order…
            </>
          ) : (
            "Place order"
          )}
        </Button>
        {!canPlace && !placing && (
          <p className="text-center text-xs text-muted-foreground">
            Prices are still loading or some items couldn&apos;t be loaded.
          </p>
        )}
        <p className="text-center text-xs text-muted-foreground">
          This is a demo store. No real order is placed and nothing is shipped.
        </p>
      </div>
      <p role="status" className="sr-only">
        {placing ? "Placing your order." : ""}
      </p>
    </div>
  );
}
