"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedField } from "../hooks/use-debounced-field";
import { MAX_QUERY_LENGTH, normalizeQuery } from "../lib/catalog-params";

interface CatalogSearchProps {
  /** Committed search text from the URL. */
  value: string;
  onCommit: (q: string) => void;
}

export function CatalogSearch({ value, onCommit }: CatalogSearchProps) {
  const { text, setText, flush } = useDebouncedField({
    value,
    onCommit,
    normalize: normalizeQuery,
  });

  return (
    <form
      role="search"
      aria-label="Search the catalog"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        flush();
      }}
    >
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        name="q"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search title, author or ISBN"
        aria-label="Search books"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        className="h-10 pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {text !== "" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => {
            setText("");
            onCommit("");
          }}
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </form>
  );
}
