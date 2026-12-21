"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ErrorSummary, TextField, collectErrors } from "@/features/checkout";
import { signUpSchema, type SignUpInput } from "../lib/auth-schema";
import { useAuthStore } from "../store/auth-store";

const ID_PREFIX = "sign-up";
const LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  password: "Password",
  confirmPassword: "Confirm password",
};

/**
 * MOCK sign up. The password is validated, then dropped: it is never stored,
 * logged or sent anywhere. See `auth-schema.ts`.
 */
export function SignUpForm() {
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const [attempts, setAttempts] = useState(0);
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });
  const { control, handleSubmit, formState } = form;
  const items = collectErrors(formState.errors, LABELS);

  function onValid(values: SignUpInput) {
    signIn({ name: values.name.trim(), email: values.email.trim() });
    router.push("/orders");
  }

  return (
    <form
      noValidate
      aria-label="Create account"
      onSubmit={handleSubmit(onValid, () => setAttempts((n) => n + 1))}
      className="flex flex-col gap-4"
    >
      {attempts > 0 && (
        <ErrorSummary items={items} attempt={attempts} idPrefix={ID_PREFIX} />
      )}
      <TextField
        control={control}
        idPrefix={ID_PREFIX}
        name="name"
        label="Name"
        autoComplete="name"
        maxLength={100}
      />
      <TextField
        control={control}
        idPrefix={ID_PREFIX}
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        spellCheck={false}
      />
      <TextField
        control={control}
        idPrefix={ID_PREFIX}
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        maxLength={128}
      />
      <TextField
        control={control}
        idPrefix={ID_PREFIX}
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        maxLength={128}
      />
      <Button type="submit" size="lg" className="h-11 w-full">
        Create account
      </Button>
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
