import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="border-b bg-brand-50 dark:bg-brand-950/40"
    >
      <div className="mx-auto flex w-full max-w-page flex-col items-start gap-6 px-gutter py-section md:py-20">
        <p className="text-sm font-medium tracking-wider text-primary uppercase">
          New season, new stories
        </p>
        <h1
          id="hero-heading"
          className="max-w-3xl text-display text-balance text-brand-900 dark:text-brand-50"
        >
          Your next favourite book is one page away.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          {siteConfig.name} brings together quiet mysteries, far-off galaxies
          and everything in between. Hand-picked reads, delivered to your door.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="#bestsellers"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 px-5 text-base",
            )}
          >
            Shop bestsellers
          </a>
          <a
            href="#genres"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 px-5 text-base",
            )}
          >
            Browse genres
          </a>
        </div>
      </div>
    </section>
  );
}
