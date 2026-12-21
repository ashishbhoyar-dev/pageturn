"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { countActiveFilters, type CatalogParams } from "../lib/catalog-params";
import { FilterPanel } from "./filter-panel";

interface MobileFiltersProps {
  params: CatalogParams;
  setParams: React.ComponentProps<typeof FilterPanel>["setParams"];
  onClear: () => void;
  /** Total matches for the current filters; `undefined` while unknown. */
  total: number | undefined;
}

/** Filters in a bottom sheet; shown below `lg` (the sidebar takes over above). */
export function MobileFilters({
  params,
  setParams,
  onClear,
  total,
}: MobileFiltersProps) {
  const active = countActiveFilters(params);

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-3 lg:hidden"
            aria-label={active > 0 ? `Filters, ${active} active` : "Filters"}
          />
        }
      >
        <SlidersHorizontal aria-hidden="true" />
        Filters
        {active > 0 && (
          <span
            aria-hidden="true"
            className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] leading-none font-semibold text-primary-foreground"
          >
            {active}
          </span>
        )}
      </SheetTrigger>

      <SheetContent
        side="bottom"
        className="max-h-[85dvh] rounded-t-2xl"
        data-testid="filters-sheet"
      >
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Filters</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-2">
          <FilterPanel
            params={params}
            setParams={setParams}
            onClear={onClear}
          />
        </div>
        <SheetFooter className="border-t">
          <SheetClose
            render={<Button type="button" size="lg" className="h-11" />}
          >
            {total === undefined
              ? "Show results"
              : `Show ${total} ${total === 1 ? "book" : "books"}`}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
