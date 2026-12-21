"use client";

import { Tag, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCents } from "@/lib/format";
import { MAX_PROMO_LENGTH, type CartTotals } from "../lib/cart-logic";
import { useCartStore } from "../store/cart-store";

interface PromoCodeFieldProps {
  promoCode: string | null;
  totals: CartTotals;
}

export function PromoCodeField({ promoCode, totals }: PromoCodeFieldProps) {
  const applyPromo = useCartStore((s) => s.applyPromo);
  const removePromo = useCartStore((s) => s.removePromo);
  const inputId = useId();
  const errorId = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = applyPromo(text);
    if (result.ok) {
      setText("");
      setError(null);
    } else {
      setError(
        result.reason === "empty"
          ? "Enter a promo code."
          : "That code isn't valid. Check it and try again.",
      );
    }
  }

  if (promoCode) {
    const { promo } = totals;
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium">Promo code</p>
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/50 px-3 py-2">
          <p className="flex min-w-0 items-center gap-2 text-sm">
            <Tag aria-hidden="true" className="size-4 shrink-0" />
            <span className="font-mono font-semibold">{promoCode}</span>
          </p>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="h-9 px-2.5"
            onClick={removePromo}
            aria-label={`Remove promo code ${promoCode}`}
          >
            <X aria-hidden="true" /> Remove
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {promo.status === "applied" && `${promo.promo.description} applied.`}
          {promo.status === "min-subtotal" &&
            `${promo.promo.code} applies once your subtotal reaches ${formatCents(promo.minSubtotalCents)}.`}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        Promo code
      </label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          maxLength={MAX_PROMO_LENGTH}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-10 flex-1 font-mono uppercase placeholder:font-sans placeholder:normal-case"
          placeholder="Enter code"
        />
        <Button type="submit" variant="outline" size="lg" className="h-10 px-4">
          Apply
        </Button>
      </div>
      <p id={errorId} role="alert" className="min-h-4 text-xs text-destructive">
        {error}
      </p>
    </form>
  );
}
