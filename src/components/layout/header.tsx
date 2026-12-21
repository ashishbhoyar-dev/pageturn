import Link from "next/link";
import { primaryNav } from "@/config/site";
import { AccountLinks } from "@/features/auth";
import { CartDrawer } from "@/features/cart";
import { WishlistLink } from "@/features/wishlist";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { SearchBar } from "./search-bar";
import { ThemeToggle } from "./theme-toggle";

/**
 * Mobile-first, sticky header.
 *  - < md:   row 1 = menu, logo, actions; row 2 = full-width search
 *  - md:     search moves inline between logo and actions
 *  - lg:     inline nav replaces the hamburger menu
 */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
      <div className="mx-auto flex w-full max-w-page flex-wrap items-center gap-x-2 gap-y-2 px-gutter py-2 md:flex-nowrap md:gap-x-4 md:py-0">
        <div className="flex h-header items-center gap-1 md:gap-2">
          <MobileNav />
          <Logo />
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 lg:flex xl:gap-2"
        >
          {primaryNav.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Pushes actions to the right on mobile; flexes as the search on md+. */}
        <div className="order-3 w-full md:order-none md:mx-auto md:max-w-md md:flex-1 lg:max-w-lg">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <ThemeToggle />
          {/* On phones these live in the menu, which keeps the header short. */}
          <div className="hidden items-center gap-1 md:flex">
            <AccountLinks />
            <WishlistLink />
          </div>
          <CartDrawer />
        </div>
      </div>
    </header>
  );
}
