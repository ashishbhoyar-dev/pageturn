import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** Builds the URL for a page; keeps all other filters. */
  hrefFor: (page: number) => string;
  /** Called when the user picks a page (e.g. to scroll results into view). */
  onNavigate?: () => void;
}

/** 1 ... 4 [5] 6 ... 12 — always shows first, last and the current neighbours. */
export function pageWindow(current: number, total: number): (number | "gap")[] {
  const pages = new Set(
    [1, total, current - 1, current, current + 1].filter(
      (p) => p >= 1 && p <= total,
    ),
  );
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0) {
      const skipped = p - sorted[i - 1] - 1;
      // An ellipsis hiding a single page is pointless: show that page instead.
      if (skipped === 1) out.push(p - 1);
      else if (skipped > 1) out.push("gap");
    }
    out.push(p);
  });
  return out;
}

const itemClass = "h-10 min-w-10 px-3";

export function Pagination({
  page,
  totalPages,
  hrefFor,
  onNavigate,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const edge = (
    disabled: boolean,
    target: number,
    label: string,
    icon: React.ReactNode,
  ) =>
    disabled ? (
      <span
        aria-disabled="true"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          itemClass,
          "pointer-events-none opacity-50",
        )}
      >
        {icon}
        <span className="sr-only">{label}</span>
      </span>
    ) : (
      <Link
        href={hrefFor(target)}
        scroll={false}
        onClick={onNavigate}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          itemClass,
        )}
      >
        {icon}
        <span className="sr-only">{label}</span>
      </Link>
    );

  return (
    <nav aria-label="Pagination" className="flex justify-center pt-8">
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          {edge(
            page <= 1,
            page - 1,
            "Previous page",
            <ChevronLeft aria-hidden="true" />,
          )}
        </li>
        {pageWindow(page, totalPages).map((item, i) =>
          item === "gap" ? (
            <li
              key={`gap-${i}`}
              aria-hidden="true"
              className="px-1 text-muted-foreground"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefFor(item)}
                scroll={false}
                onClick={item === page ? undefined : onNavigate}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Page ${item}`}
                className={cn(
                  buttonVariants({
                    variant: item === page ? "default" : "outline",
                    size: "lg",
                  }),
                  itemClass,
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li>
          {edge(
            page >= totalPages,
            page + 1,
            "Next page",
            <ChevronRight aria-hidden="true" />,
          )}
        </li>
      </ul>
    </nav>
  );
}
