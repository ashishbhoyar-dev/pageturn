"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const CHECKOUT_STEPS = [
  { id: "shipping", label: "Shipping" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number]["id"];

export function stepIndex(step: CheckoutStep) {
  return CHECKOUT_STEPS.findIndex((s) => s.id === step);
}

/**
 * Progress through checkout. The current step has `aria-current="step"`;
 * finished steps are buttons that go back to them, later steps are plain text
 * (you can't skip ahead past validation).
 */
export function CheckoutStepper({
  current,
  onGoTo,
}: {
  current: CheckoutStep;
  onGoTo: (step: CheckoutStep) => void;
}) {
  const currentIndex = stepIndex(current);

  return (
    <nav aria-label="Checkout progress">
      <ol className="flex items-center gap-2 sm:gap-3">
        {CHECKOUT_STEPS.map((step, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const body = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary text-primary",
                  !done && !active && "text-muted-foreground",
                )}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-sm font-medium",
                  !done && !active && "text-muted-foreground",
                )}
              >
                {step.label}
                {done && <span className="sr-only"> (completed)</span>}
              </span>
            </>
          );
          return (
            <li
              key={step.id}
              className="flex items-center gap-2 sm:gap-3"
              aria-current={active ? "step" : undefined}
            >
              {done ? (
                <button
                  type="button"
                  onClick={() => onGoTo(step.id)}
                  className="-mx-1 flex min-h-10 items-center gap-2 rounded-md px-1 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {body}
                </button>
              ) : (
                <span className="flex min-h-10 items-center gap-2">{body}</span>
              )}
              {i < CHECKOUT_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="h-px w-4 bg-border sm:w-10"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
