import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center gap-3 px-gutter py-section text-center">
      <h1 className="text-headline">Page not found</h1>
      <p className="max-w-md text-muted-foreground">
        We couldn&apos;t find that page. The book may have been removed, or the
        link may be mistyped.
      </p>
      <Link
        href="/catalog"
        className={cn(buttonVariants({ size: "lg" }), "mt-2 h-10 px-4")}
      >
        Browse all books
      </Link>
    </section>
  );
}
