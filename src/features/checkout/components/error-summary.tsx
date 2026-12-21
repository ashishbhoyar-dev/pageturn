"use client";

import { useEffect, useRef } from "react";
import type { FieldErrors, FieldValues } from "react-hook-form";
import { fieldId } from "./form-fields";

export interface ErrorItem {
  name: string;
  label: string;
  message: string;
}

/** Collects field errors in form order, skipping fields without a message. */
export function collectErrors<T extends FieldValues>(
  errors: FieldErrors<T>,
  labels: Readonly<Record<string, string>>,
): ErrorItem[] {
  const record = errors as Record<string, { message?: unknown } | undefined>;
  return Object.keys(labels).flatMap((name) => {
    const message = record[name]?.message;
    return typeof message === "string"
      ? [{ name, label: labels[name], message }]
      : [];
  });
}

/**
 * Lists everything wrong with a form after a failed submit. It takes focus
 * so screen reader users hear it, and each entry moves focus to its field.
 */
export function ErrorSummary({
  items,
  attempt,
  idPrefix = "checkout",
}: {
  items: ErrorItem[];
  /** Counts failed submits; each new one moves focus back to the summary. */
  attempt: number;
  idPrefix?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const hasItems = items.length > 0;

  // Runs after the summary is in the DOM (the errors arrive a render after
  // the failed submit), and not again while the shopper fixes fields one by one.
  useEffect(() => {
    if (hasItems) ref.current?.focus();
  }, [attempt, hasItems]);

  if (!hasItems) return null;
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={`${idPrefix}-error-summary-title`}
      className="mb-5 rounded-lg border border-destructive/50 bg-destructive/5 p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <h3
        id={`${idPrefix}-error-summary-title`}
        className="text-sm font-semibold text-destructive"
      >
        {items.length === 1
          ? "There is 1 problem with your details"
          : `There are ${items.length} problems with your details`}
      </h3>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item.name}>
            <a
              href={`#${fieldId(idPrefix, item.name)}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(fieldId(idPrefix, item.name))?.focus();
              }}
              className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {item.label}: {item.message}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
