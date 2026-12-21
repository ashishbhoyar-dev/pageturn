"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { genreLinks, siteConfig } from "@/config/site";

const linkClass =
  "text-foreground hover:bg-accent focus-visible:ring-ring/50 block rounded-md px-3 py-2.5 text-base outline-none focus-visible:ring-3";

/** Hamburger menu for viewports below `lg`; the header nav takes over above. */
export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="size-10 lg:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-xl">{siteConfig.name}</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-2 pb-6">
          <SheetClose render={<Link href="/catalog" className={linkClass} />}>
            All books
          </SheetClose>
          <p className="px-3 pt-4 pb-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Browse by genre
          </p>
          {genreLinks.map((link) => (
            <SheetClose
              key={link.href}
              render={<Link href={link.href} className={linkClass} />}
            >
              {link.label}
            </SheetClose>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
