"use client";

import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  CARD_BRAND_LABELS,
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  type PaymentInput,
} from "../lib/checkout-schema";
import { ErrorSummary, collectErrors } from "./error-summary";
import { TextField } from "./form-fields";

const LABELS: Record<string, string> = {
  cardholder: "Name on card",
  cardNumber: "Card number",
  expiry: "Expiry date",
  cvc: "Security code",
};

/**
 * MOCK payment form. The values live only in this form's memory: they are not
 * saved to storage, put in the URL, or logged, and are sent once, over the
 * place-order request, then dropped. A real integration must use the payment
 * provider's hosted fields so card data never reaches this app.
 */
export function PaymentStep({
  form,
  declineMessage,
  onBack,
  onContinue,
}: {
  form: UseFormReturn<PaymentInput>;
  /** Set when the last attempt was declined. */
  declineMessage: string | null;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { control, handleSubmit, formState } = form;
  const cardNumber = useWatch({ control, name: "cardNumber" });
  const [attempts, setAttempts] = useState(0);
  const declineRef = useRef<HTMLDivElement>(null);
  const items = collectErrors(formState.errors, LABELS);
  const brand = detectCardBrand(cardNumber ?? "");

  useEffect(() => {
    if (declineMessage) declineRef.current?.focus();
  }, [declineMessage]);

  return (
    <form
      noValidate
      aria-label="Payment details"
      onSubmit={handleSubmit(onContinue, () => setAttempts((n) => n + 1))}
    >
      <div
        role="note"
        className="mb-5 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
      >
        <p className="font-semibold">Demo payment: no card is charged</p>
        <p className="mt-1 text-muted-foreground">
          Use the test card{" "}
          <span className="font-mono">4242 4242 4242 4242</span> with any future
          expiry and any 3-digit code. To see a declined payment, use{" "}
          <span className="font-mono">4000 0000 0000 0002</span>. Don&apos;t
          enter a real card number.
        </p>
      </div>

      {declineMessage && (
        <div
          ref={declineRef}
          role="alert"
          tabIndex={-1}
          className="mb-5 rounded-lg border border-destructive/50 bg-destructive/5 p-3 text-sm font-medium text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {declineMessage}
        </div>
      )}

      {attempts > 0 && <ErrorSummary items={items} attempt={attempts} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          control={control}
          name="cardholder"
          label="Name on card"
          autoComplete="cc-name"
          className="sm:col-span-2"
        />
        <TextField
          control={control}
          name="cardNumber"
          label="Card number"
          autoComplete="cc-number"
          inputMode="numeric"
          maxLength={23}
          placeholder="1234 5678 9012 3456"
          format={formatCardNumber}
          spellCheck={false}
          hint={
            brand === "card" ? undefined : `${CARD_BRAND_LABELS[brand]} card`
          }
          className="sm:col-span-2"
        />
        <TextField
          control={control}
          name="expiry"
          label="Expiry date"
          autoComplete="cc-exp"
          inputMode="numeric"
          maxLength={5}
          placeholder="MM/YY"
          format={formatExpiry}
          spellCheck={false}
        />
        <TextField
          control={control}
          name="cvc"
          label="Security code"
          autoComplete="cc-csc"
          inputMode="numeric"
          maxLength={4}
          placeholder={brand === "amex" ? "4 digits" : "3 digits"}
          format={(next) => next.replace(/\D/g, "").slice(0, 4)}
          spellCheck={false}
        />
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Lock aria-hidden="true" className="size-3.5" />
        Card details stay in this page and are never saved. Only the card type
        and last four digits appear on your order.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="h-10 px-3"
          onClick={onBack}
        >
          Back to shipping
        </Button>
        <Button type="submit" size="lg" className="h-11 px-6">
          Review order
        </Button>
      </div>
    </form>
  );
}
