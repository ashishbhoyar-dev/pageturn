"use client";

import { getErrorDigest } from "@/lib/error-digest";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the
 * whole document, so it brings its own <html> and <body>, and it applies the
 * saved theme the same way the root layout does (a stylesheet-only page would
 * otherwise ignore the dark class). Only a generic message is shown.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = getErrorDigest(error);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-headline">Something went wrong</h1>
        <p className="max-w-md text-muted-foreground">
          PageTurn hit an unexpected problem. Please try again.
        </p>
        {digest && (
          <p className="text-xs text-muted-foreground">
            Reference: <span className="font-mono">{digest}</span>
          </p>
        )}
        <button
          type="button"
          onClick={() => retry()}
          className="mt-2 h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
