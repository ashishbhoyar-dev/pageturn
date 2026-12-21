"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { buttonVariants } from "@/components/ui/button";
import { EmptyCart, useCartStore, useCartView } from "@/features/cart";
import type { CartView } from "@/features/cart";
import { bookKeys } from "@/features/catalog/client";
import { useOrdersStore } from "@/features/orders";
import { formatCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  EMPTY_PAYMENT,
  EMPTY_SHIPPING,
  createPaymentSchema,
  defaultCountryFor,
  regionForCountry,
  shippingSchema,
  type PaymentInput,
  type ShippingInput,
} from "../lib/checkout-schema";
import { placeOrder } from "../lib/place-order";
import {
  CHECKOUT_STEPS,
  CheckoutStepper,
  stepIndex,
  type CheckoutStep,
} from "./checkout-stepper";
import { CheckoutSummary } from "./checkout-summary";
import { PaymentStep } from "./payment-step";
import { ReviewStep, type ReviewNotice } from "./review-step";
import { ShippingStep } from "./shipping-step";

const STEP_TITLES: Record<CheckoutStep, string> = {
  shipping: "Shipping details",
  payment: "Payment",
  review: "Review your order",
};

// Sized like EmptyCart so the footer doesn't jump when the cart hydrates. The
// text is visible from the first paint (the cart lives in localStorage, so the
// server can't render the real content), and is at least as large as the
// empty-state text so that text stays the page's largest contentful paint.
function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex h-[282px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center"
    >
      <p className="text-lg font-semibold">Loading checkout…</p>
      <p className="max-w-sm text-muted-foreground">
        Checking your saved books, their current prices and how many are in
        stock. This only takes a moment.
      </p>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      {children}
    </div>
  );
}

export function CheckoutFlow() {
  const view = useCartView();
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  if (placedOrderId) {
    // Also what Back shows after ordering (the page is kept alive).
    return (
      <Notice>
        <p role="status" className="text-lg font-semibold">
          Your order has been placed.
        </p>
        <Link
          href={`/checkout/confirmation/${placedOrderId}`}
          className={cn(buttonVariants({ size: "lg" }), "mt-2 h-10 px-4")}
        >
          View your order
        </Link>
      </Notice>
    );
  }
  if (!view.hydrated) return <CheckoutSkeleton />;
  if (view.lines.length === 0) return <EmptyCart />;
  if (view.totals.itemCount === 0 && !view.isLoading && !view.hasError) {
    return (
      <Notice>
        <h2 className="text-lg font-semibold">
          Nothing in your cart can be purchased right now
        </h2>
        <p className="max-w-sm text-muted-foreground">
          The items in your cart are unavailable or out of stock.
        </p>
        <Link
          href="/cart"
          className={cn(buttonVariants({ size: "lg" }), "mt-2 h-10 px-4")}
        >
          Back to your cart
        </Link>
      </Notice>
    );
  }

  return <CheckoutSteps view={view} onPlaced={setPlacedOrderId} />;
}

function CheckoutSteps({
  view,
  onPlaced,
}: {
  view: CartView;
  onPlaced: (orderId: string) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setRegion = useCartStore((s) => s.setRegion);
  const removePromo = useCartStore((s) => s.removePromo);

  const [step, setStep] = useState<CheckoutStep>("shipping");
  const [shipping, setShipping] = useState<ShippingInput | null>(null);
  const [payment, setPayment] = useState<PaymentInput | null>(null);
  const [declineMessage, setDeclineMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<ReviewNotice | null>(null);
  const [placing, setPlacing] = useState(false);
  const placingRef = useRef(false);

  const shippingForm = useForm<ShippingInput>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      ...EMPTY_SHIPPING,
      country: defaultCountryFor(view.region),
    },
    mode: "onTouched",
    // The error summary takes focus instead and links to each field.
    shouldFocusError: false,
  });
  const [paymentSchema] = useState(() => createPaymentSchema());
  const paymentForm = useForm<PaymentInput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: EMPTY_PAYMENT,
    mode: "onTouched",
    shouldFocusError: false,
  });

  // Move focus to the step heading when the step changes (not on first load).
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current !== step) {
      shownStep.current = step;
      // A decline alert on the payment step takes focus instead.
      if (!declineMessage) headingRef.current?.focus();
    }
  }, [step, declineMessage]);

  const canPlace =
    view.totals.itemCount > 0 && !view.isLoading && !view.hasError;

  function goTo(next: CheckoutStep) {
    // Only back to steps already completed.
    if (stepIndex(next) < stepIndex(step)) {
      setNotice(null);
      setStep(next);
    }
  }

  async function place() {
    if (placingRef.current || !canPlace || !shipping || !payment) return;
    placingRef.current = true;
    setPlacing(true);
    setNotice(null);

    const outcome = await placeOrder({
      items: view.lines
        .filter((l) => l.status === "ok")
        .map((l) => ({ bookId: l.bookId, quantity: l.effectiveQuantity })),
      promoCode: view.promoCode,
      region: regionForCountry(shipping.country),
      expectedTotalCents: view.totals.totalCents,
      shipping,
      payment,
    });

    if (outcome.ok) {
      useOrdersStore.getState().addOrder(outcome.order);
      onPlaced(outcome.order.id);
      useCartStore.getState().clear();
      router.push(`/checkout/confirmation/${outcome.order.id}`);
      return; // Leave `placing` set: this page is going away.
    }

    placingRef.current = false;
    setPlacing(false);

    switch (outcome.kind) {
      case "price-changed":
        void queryClient.invalidateQueries({ queryKey: bookKeys.details() });
        setNotice({
          tone: "info",
          message: `Prices changed since you last looked. The new total is ${formatCents(outcome.currentTotalCents)}. Review it, then place your order again.`,
        });
        break;
      case "unavailable":
        void queryClient.invalidateQueries({ queryKey: bookKeys.details() });
        setNotice({
          tone: "error",
          message:
            "Some items are no longer available in the quantity you chose. We've updated your order. Review it, or go back to your cart.",
        });
        break;
      case "promo-invalid":
        removePromo();
        setNotice({
          tone: "error",
          message: "Your promo code is no longer valid, so we removed it.",
        });
        break;
      case "payment":
        setDeclineMessage(
          outcome.reason === "insufficient-funds"
            ? "Your card has insufficient funds. Try a different card."
            : "Your card was declined. Try a different card.",
        );
        setStep("payment");
        break;
      case "invalid":
        setNotice({
          tone: "error",
          message:
            "We couldn't accept some of your details. Check your shipping and payment details, then try again.",
        });
        break;
      case "network":
        setNotice({
          tone: "error",
          message:
            "We couldn't reach the store. Check your connection and try again. You haven't been charged.",
        });
        break;
      default:
        setNotice({
          tone: "error",
          message:
            "Something went wrong placing your order. Try again in a moment. You haven't been charged.",
        });
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
      <div className="min-w-0">
        <CheckoutStepper current={step} onGoTo={goTo} />

        {/* Compact summary for small screens; the sidebar takes over at lg. */}
        <details className="mt-5 rounded-xl border lg:hidden">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <span>Order summary</span>
            <span className="font-semibold">
              {formatCents(view.totals.totalCents)}
            </span>
          </summary>
          <div className="border-t p-3">
            <CheckoutSummary view={view} />
          </div>
        </details>

        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-6 mb-4 text-xl font-semibold outline-none"
        >
          <span className="sr-only">
            Step {stepIndex(step) + 1} of {CHECKOUT_STEPS.length}:{" "}
          </span>
          {STEP_TITLES[step]}
        </h2>

        {step === "shipping" && (
          <ShippingStep
            form={shippingForm}
            onCountryChange={(country) => setRegion(regionForCountry(country))}
            onContinue={() => {
              const parsed = shippingSchema.safeParse(shippingForm.getValues());
              if (!parsed.success) return;
              setShipping(parsed.data);
              setRegion(regionForCountry(parsed.data.country));
              setStep("payment");
            }}
          />
        )}

        {step === "payment" && (
          <PaymentStep
            form={paymentForm}
            declineMessage={declineMessage}
            onBack={() => goTo("shipping")}
            onContinue={() => {
              const parsed = paymentSchema.safeParse(paymentForm.getValues());
              if (!parsed.success) return;
              setPayment(parsed.data);
              setDeclineMessage(null);
              setStep("review");
            }}
          />
        )}

        {step === "review" && shipping && payment && (
          <ReviewStep
            shipping={shipping}
            payment={payment}
            promoCode={view.promoCode}
            canPlace={canPlace}
            placing={placing}
            notice={notice}
            onEditShipping={() => goTo("shipping")}
            onEditPayment={() => goTo("payment")}
            onPlace={() => void place()}
          />
        )}
      </div>

      <aside
        aria-label="Order summary"
        className="hidden lg:sticky lg:top-28 lg:block"
      >
        <CheckoutSummary view={view} />
        <p className="mt-3 text-center text-sm">
          <Link
            href="/cart"
            className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Edit cart
          </Link>
        </p>
      </aside>
    </div>
  );
}
