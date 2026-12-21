import type { Metadata } from "next";
import { SignInForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <div className="mx-auto w-full max-w-md px-gutter py-8 md:py-10">
      <h1 className="mb-2 text-headline">Sign in</h1>
      <p
        role="note"
        className="mb-6 rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground"
      >
        This is a demo. Any email and password will do: nothing is checked or
        stored on a server, and your password is never saved.
      </p>
      <SignInForm />
    </div>
  );
}
