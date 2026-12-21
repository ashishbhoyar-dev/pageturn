"use client";

import Link from "next/link";
import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { SHIPPING_RATES } from "@/features/cart/logic";
import { CA_PROVINCES, INTL_COUNTRIES, US_STATES } from "../lib/address-data";
import { regionForCountry, type ShippingInput } from "../lib/checkout-schema";
import { ErrorSummary, collectErrors } from "./error-summary";
import { SelectField, TextField, TextareaField } from "./form-fields";

const LABELS: Record<string, string> = {
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  country: "Country",
  line1: "Street address",
  line2: "Apartment, suite, etc.",
  city: "City",
  state: "State or region",
  postalCode: "Postal code",
  note: "Delivery note",
};

const COUNTRY_OPTIONS = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  ...INTL_COUNTRIES.map((c) => ({ value: c.code, label: c.name })),
];

const toOptions = (list: readonly { code: string; name: string }[]) =>
  list.map((r) => ({ value: r.code, label: r.name }));

export function ShippingStep({
  form,
  onCountryChange,
  onContinue,
}: {
  form: UseFormReturn<ShippingInput>;
  onCountryChange: (country: string) => void;
  onContinue: () => void;
}) {
  const { control, handleSubmit, formState, setValue, clearErrors } = form;
  const country = useWatch({ control, name: "country" });
  const [attempts, setAttempts] = useState(0);
  const items = collectErrors(formState.errors, LABELS);

  const rate = SHIPPING_RATES[regionForCountry(country)];

  return (
    <form
      noValidate
      aria-label="Shipping details"
      onSubmit={handleSubmit(onContinue, () => setAttempts((n) => n + 1))}
    >
      {attempts > 0 && <ErrorSummary items={items} attempt={attempts} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          control={control}
          name="fullName"
          label="Full name"
          autoComplete="name"
          className="sm:col-span-2"
        />
        <TextField
          control={control}
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          hint="We'd send your receipt here (this demo sends no email)."
        />
        <TextField
          control={control}
          name="phone"
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          optional
          hint="For delivery updates."
        />
        <SelectField
          control={control}
          name="country"
          label="Country"
          autoComplete="country"
          options={COUNTRY_OPTIONS}
          className="sm:col-span-2"
          onValueChange={(next) => {
            setValue("state", "");
            clearErrors(["state", "postalCode"]);
            onCountryChange(next);
          }}
        />
        <TextField
          control={control}
          name="line1"
          label="Street address"
          autoComplete="address-line1"
          className="sm:col-span-2"
        />
        <TextField
          control={control}
          name="line2"
          label="Apartment, suite, etc."
          autoComplete="address-line2"
          optional
          className="sm:col-span-2"
        />
        <TextField
          control={control}
          name="city"
          label="City"
          autoComplete="address-level2"
        />
        {country === "US" || country === "CA" ? (
          <SelectField
            control={control}
            name="state"
            label={country === "US" ? "State" : "Province"}
            autoComplete="address-level1"
            placeholder={
              country === "US" ? "Choose a state" : "Choose a province"
            }
            options={toOptions(country === "US" ? US_STATES : CA_PROVINCES)}
          />
        ) : (
          <TextField
            control={control}
            name="state"
            label="State or region"
            autoComplete="address-level1"
            optional
          />
        )}
        <TextField
          control={control}
          name="postalCode"
          label={country === "US" ? "ZIP code" : "Postal code"}
          autoComplete="postal-code"
          maxLength={16}
        />
        <TextareaField
          control={control}
          name="note"
          label="Delivery note"
          optional
          maxLength={300}
          className="sm:col-span-2"
        />
      </div>

      <p className="mt-4 rounded-lg bg-muted/60 p-3 text-sm" role="status">
        Shipping to {rate.label}: usually {rate.eta}.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/cart"
          className="inline-flex min-h-10 items-center rounded-md px-1 text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Back to cart
        </Link>
        <Button type="submit" size="lg" className="h-11 px-6">
          Continue to payment
        </Button>
      </div>
    </form>
  );
}
