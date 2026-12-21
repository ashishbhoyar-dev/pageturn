import Link from "next/link";
import { genreLinks, siteConfig } from "@/config/site";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="mt-section border-t bg-secondary/50">
      <div className="mx-auto grid w-full max-w-page gap-8 px-gutter py-section lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-1">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Books for every kind of reader, from quiet mysteries to far-off
            galaxies.
          </p>
        </div>

        <nav aria-label="Browse by genre" className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            Browse by genre
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {genreLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block rounded-md py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t">
        <p className="mx-auto w-full max-w-page px-gutter py-4 text-xs text-muted-foreground">
          &copy; {siteConfig.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
