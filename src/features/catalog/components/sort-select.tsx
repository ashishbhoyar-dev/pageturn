import { BOOK_SORTS, type BookSort } from "../types/book-query";
import { SORT_LABELS } from "../lib/catalog-params";

interface SortSelectProps {
  value: BookSort;
  onChange: (sort: BookSort) => void;
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="shrink-0 text-muted-foreground">Sort by</span>
      <select
        value={value}
        onChange={(e) => {
          const next = BOOK_SORTS.find((s) => s === e.target.value);
          if (next) onChange(next);
        }}
        className="h-10 min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:[&>option]:bg-popover"
      >
        {BOOK_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>
    </label>
  );
}
