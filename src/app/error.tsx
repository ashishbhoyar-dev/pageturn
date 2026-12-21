"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { getErrorDigest } from "@/lib/error-digest";
import { cn } from "@/lib/utils";

/**
 * Error boundary for every route below the root layout. The header and footer
 * stay in place. Only a generic message and the digest are shown: the error's
 * own message can contain server details and is never rendered.
 */
export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = getErrorDigest(error);

  return (
    <section
      role="alert"
      className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center gap-3 px-gutter py-section text-center"
    >
      <h1 className="text-headline">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">
        We hit an unexpected problem loading this page. You can try again, or
        head back to the catalog.
      </p>
      {digest && (
        <p className="text-xs text-muted-foreground">
          Reference: <span className="font-mono">{digest}</span>
        </p>
      )}
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          size="lg"
          className="h-10 px-4"
          onClick={() => retry()}
        >
          Try again
        </Button>
        <Link
          href="/catalog"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 px-4",
          )}
        >
          Browse all books
        </Link>
      </div>
    </section>
  );
}
