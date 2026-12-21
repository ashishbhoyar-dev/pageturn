"use client";

import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { MAX_PRICE, parsePrice } from "../lib/catalog-params";

interface PriceRangeFilterProps {
  minPrice: number | undefined;
  maxPrice: number | undefined;
  onCommit: (range: { minPrice?: number; maxPrice?: number }) => void;
}

const DEBOUNCE_MS = 400;

const keyOf = (min: number | undefined, max: number | undefined) =>
  `${min ?? ""}-${max ?? ""}`;

type Parsed =
  { ok: true; value: number | undefined } | { ok: false; message: string };

function parseField(text: string, label: string): Parsed {
  if (text.trim() === "") return { ok: true, value: undefined };
  const value = parsePrice(text);
  return value === undefined
    ? {
        ok: false,
        message: `${label} must be a number from 0 to ${MAX_PRICE}.`,
      }
    : { ok: true, value };
}

/**
 * Min/max price inputs. Typing is debounced; an invalid entry or min > max
 * shows an inline message and is never written to the URL.
 */
export function PriceRangeFilter({
  minPrice,
  maxPrice,
  onCommit,
}: PriceRangeFilterProps) {
  const id = useId();
  const [minText, setMinText] = useState(minPrice?.toString() ?? "");
  const [maxText, setMaxText] = useState(maxPrice?.toString() ?? "");
  const urlKey = keyOf(minPrice, maxPrice);
  const [seenKey, setSeenKey] = useState(urlKey);
  const [committedKey, setCommittedKey] = useState(urlKey);

  // The URL changed from outside (back/forward, "clear all"): adopt it, unless
  // it is just the echo of what we committed ourselves.
  if (urlKey !== seenKey) {
    setSeenKey(urlKey);
    if (urlKey !== committedKey) {
      setCommittedKey(urlKey);
      setMinText(minPrice?.toString() ?? "");
      setMaxText(maxPrice?.toString() ?? "");
    }
  }

  const min = parseField(minText, "Minimum price");
  const max = parseField(maxText, "Maximum price");
  const error = !min.ok
    ? min.message
    : !max.ok
      ? max.message
      : min.value !== undefined &&
          max.value !== undefined &&
          min.value > max.value
        ? "Minimum price can't be higher than the maximum."
        : null;

  const candidateKey =
    min.ok && max.ok && !error ? keyOf(min.value, max.value) : null;
  const candidateMin = min.ok ? min.value : undefined;
  const candidateMax = max.ok ? max.value : undefined;

  useEffect(() => {
    if (candidateKey === null || candidateKey === committedKey) return;
    const timer = setTimeout(() => {
      setCommittedKey(candidateKey);
      onCommit({ minPrice: candidateMin, maxPrice: candidateMax });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [candidateKey, candidateMin, candidateMax, committedKey, onCommit]);

  const errorId = `${id}-error`;

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">Price</legend>
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Minimum price in dollars</span>
          <span className="relative block">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground"
            >
              $
            </span>
            <Input
              inputMode="decimal"
              autoComplete="off"
              placeholder="Min"
              value={minText}
              onChange={(e) => setMinText(e.target.value)}
              aria-invalid={!min.ok || undefined}
              aria-describedby={error ? errorId : undefined}
              className="h-10 pl-6"
            />
          </span>
        </label>
        <span aria-hidden="true" className="text-muted-foreground">
          –
        </span>
        <label className="flex-1">
          <span className="sr-only">Maximum price in dollars</span>
          <span className="relative block">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground"
            >
              $
            </span>
            <Input
              inputMode="decimal"
              autoComplete="off"
              placeholder="Max"
              value={maxText}
              onChange={(e) => setMaxText(e.target.value)}
              aria-invalid={!max.ok || undefined}
              aria-describedby={error ? errorId : undefined}
              className="h-10 pl-6"
            />
          </span>
        </label>
      </div>
      <p
        id={errorId}
        role="alert"
        className="mt-1.5 min-h-4 text-xs text-destructive"
      >
        {error}
      </p>
    </fieldset>
  );
}
