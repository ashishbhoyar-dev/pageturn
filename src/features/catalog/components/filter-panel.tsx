"use client";

import { useCallback, useId } from "react";
import { Button } from "@/components/ui/button";
import { FORMATS, GENRES } from "../types/book";
import {
  FORMAT_LABELS,
  GENRE_LABELS,
  RATING_OPTIONS,
  countActiveFilters,
  type CatalogParams,
} from "../lib/catalog-params";
import { PriceRangeFilter } from "./price-range-filter";

interface FilterPanelProps {
  params: CatalogParams;
  setParams: (
    patch: Partial<CatalogParams>,
    options?: { history?: "push" | "replace" },
  ) => void;
  onClear: () => void;
}

const rowClass =
  "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-1 text-sm hover:bg-accent has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50";
const inputClass = "size-4 shrink-0 accent-primary";

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export function FilterPanel({ params, setParams, onClear }: FilterPanelProps) {
  const ratingName = useId();
  const active = countActiveFilters(params);

  const commitPrice = useCallback(
    (range: { minPrice?: number; maxPrice?: number }) =>
      setParams(range, { history: "replace" }),
    [setParams],
  );

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-semibold">Genre</legend>
        {GENRES.map((genre) => (
          <label key={genre} className={rowClass}>
            <input
              type="checkbox"
              className={inputClass}
              checked={params.genre.includes(genre)}
              onChange={() => setParams({ genre: toggle(params.genre, genre) })}
            />
            {GENRE_LABELS[genre]}
          </label>
        ))}
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-semibold">Format</legend>
        {FORMATS.map((format) => (
          <label key={format} className={rowClass}>
            <input
              type="checkbox"
              className={inputClass}
              checked={params.format.includes(format)}
              onChange={() =>
                setParams({ format: toggle(params.format, format) })
              }
            />
            {FORMAT_LABELS[format]}
          </label>
        ))}
      </fieldset>

      <PriceRangeFilter
        minPrice={params.minPrice}
        maxPrice={params.maxPrice}
        onCommit={commitPrice}
      />

      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-semibold">Rating</legend>
        <label className={rowClass}>
          <input
            type="radio"
            name={ratingName}
            className={inputClass}
            checked={params.minRating === undefined}
            onChange={() => setParams({ minRating: undefined })}
          />
          Any rating
        </label>
        {RATING_OPTIONS.map((rating) => (
          <label key={rating} className={rowClass}>
            <input
              type="radio"
              name={ratingName}
              className={inputClass}
              checked={params.minRating === rating}
              onChange={() => setParams({ minRating: rating })}
            />
            {rating.toFixed(1)} &amp; up
          </label>
        ))}
      </fieldset>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-10"
        disabled={active === 0}
        onClick={onClear}
      >
        Clear filters
      </Button>
    </div>
  );
}
