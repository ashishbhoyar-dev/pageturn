"use client";

import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Accessible form fields wired to React Hook Form. Each field has a visible
 * label, an optional hint, and an error message linked with `aria-describedby`
 * and `aria-invalid`. The input id is `${idPrefix}-${name}` so the error
 * summary can link to (and focus) it.
 */

interface BaseProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  idPrefix?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
}

export function fieldId(prefix: string, name: string) {
  return `${prefix}-${name.replace(/\./g, "-")}`;
}

function Label({
  htmlFor,
  label,
  optional,
}: {
  htmlFor: string;
  label: string;
  optional?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium">
      {label}
      {optional && (
        <span className="font-normal text-muted-foreground"> (optional)</span>
      )}
    </label>
  );
}

function Messages({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

function describedBy(id: string, hint?: string, error?: string) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

interface TextFieldProps<T extends FieldValues> extends BaseProps<T> {
  type?: "text" | "email" | "tel" | "password";
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "tel" | "email";
  maxLength?: number;
  placeholder?: string;
  /** Rewrites what the shopper types (e.g. groups card digits). */
  format?: (next: string, previous: string) => string;
  spellCheck?: boolean;
}

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  idPrefix = "checkout",
  hint,
  optional,
  className,
  type = "text",
  autoComplete,
  inputMode,
  maxLength,
  placeholder,
  format,
  spellCheck,
}: TextFieldProps<T>) {
  const id = fieldId(idPrefix, name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const error = fieldState.error?.message;
        return (
          <div className={cn("flex flex-col gap-1.5", className)}>
            <Label htmlFor={id} label={label} optional={optional} />
            <Input
              id={id}
              ref={field.ref}
              name={field.name}
              type={type}
              value={field.value ?? ""}
              onBlur={field.onBlur}
              onChange={(e) =>
                field.onChange(
                  format
                    ? format(e.target.value, field.value ?? "")
                    : e.target.value,
                )
              }
              autoComplete={autoComplete}
              inputMode={inputMode}
              maxLength={maxLength}
              placeholder={placeholder}
              spellCheck={spellCheck}
              autoCapitalize={type === "email" ? "none" : undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(id, hint, error)}
              className="h-10"
            />
            <Messages id={id} hint={hint} error={error} />
          </div>
        );
      }}
    />
  );
}

interface SelectFieldProps<T extends FieldValues> extends BaseProps<T> {
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  autoComplete?: string;
  /** Called after the value changes (e.g. to reset a dependent field). */
  onValueChange?: (value: string) => void;
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  idPrefix = "checkout",
  hint,
  optional,
  className,
  options,
  placeholder,
  autoComplete,
  onValueChange,
}: SelectFieldProps<T>) {
  const id = fieldId(idPrefix, name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const error = fieldState.error?.message;
        return (
          <div className={cn("flex flex-col gap-1.5", className)}>
            <Label htmlFor={id} label={label} optional={optional} />
            <select
              id={id}
              ref={field.ref}
              name={field.name}
              value={field.value ?? ""}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value);
                onValueChange?.(e.target.value);
              }}
              autoComplete={autoComplete}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(id, hint, error)}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:[&>option]:bg-popover"
            >
              {placeholder !== undefined && (
                <option value="">{placeholder}</option>
              )}
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Messages id={id} hint={hint} error={error} />
          </div>
        );
      }}
    />
  );
}

export function TextareaField<T extends FieldValues>({
  control,
  name,
  label,
  idPrefix = "checkout",
  hint,
  optional,
  className,
  maxLength,
}: BaseProps<T> & { maxLength?: number }) {
  const id = fieldId(idPrefix, name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const error = fieldState.error?.message;
        return (
          <div className={cn("flex flex-col gap-1.5", className)}>
            <Label htmlFor={id} label={label} optional={optional} />
            <textarea
              id={id}
              ref={field.ref}
              name={field.name}
              value={field.value ?? ""}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value)}
              maxLength={maxLength}
              rows={3}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(id, hint, error)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
            />
            <Messages id={id} hint={hint} error={error} />
          </div>
        );
      }}
    />
  );
}
