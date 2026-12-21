import { Search } from "lucide-react";
import Form from "next/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function SearchBar({ className }: { className?: string }) {
  return (
    <Form
      action={siteConfig.searchPath}
      role="search"
      className={cn("relative w-full", className)}
    >
      <Input
        type="search"
        name="q"
        placeholder="Search title, author or ISBN"
        aria-label="Search books"
        autoComplete="off"
        maxLength={100}
        className="h-11 pr-12"
      />
      <Button
        type="submit"
        variant="ghost"
        size="icon-lg"
        className="absolute top-1/2 right-0.5 size-10 -translate-y-1/2"
        aria-label="Search"
      >
        <Search aria-hidden="true" />
      </Button>
    </Form>
  );
}
