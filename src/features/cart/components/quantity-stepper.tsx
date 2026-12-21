"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clampQuantity } from "../lib/cart-logic";

interface QuantityStepperProps {
  value: number;
  max: number;
  /** Accessible name, e.g. the book title. */
  label: string;
  onChange: (quantity: number) => void;
  className?: string;
}

/**
 * Minus / number / plus. Typing is a draft that commits (clamped) on blur or
 * Enter, so clearing the field to type a new number doesn't fight the user.
 */
export function QuantityStepper({
  value,
  max,
  label,
  onChange,
  className,
}: QuantityStepperProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const next = clampQuantity(Number(draft), max);
    setDraft(null);
    if (next !== value) onChange(next);
  }

  return (
    <div className={className} role="group" aria-labelledby={id}>
      <span id={id} className="sr-only">
        Quantity for {label}
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="size-10"
          onClick={() => onChange(value - 1)}
          disabled={value <= 1}
          aria-label={`Decrease quantity of ${label}`}
        >
          <Minus aria-hidden="true" />
        </Button>
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          aria-labelledby={id}
          value={draft ?? String(value)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          className="h-10 w-14 [appearance:textfield] text-center [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="size-10"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`Increase quantity of ${label}`}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
