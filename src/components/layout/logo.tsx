import { BookOpen } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-md font-heading text-xl font-semibold tracking-tight text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <BookOpen className="size-6 text-primary" aria-hidden="true" />
      {siteConfig.name}
    </Link>
  );
}
