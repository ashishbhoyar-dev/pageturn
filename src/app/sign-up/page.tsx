import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false },
};

export default function SignUpPage() {
  return (
    <div className="mx-auto w-full max-w-md px-gutter py-8 md:py-10">
      <h1 className="mb-2 text-headline">Create account</h1>
      <p
        role="note"
        className="mb-6 rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground"
      >
        This is a demo. No account is created on a server, and your password is
        never saved. Only your name and email are remembered in this browser.
      </p>
      <SignUpForm />
    </div>
  );
}
