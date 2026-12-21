import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView, CatalogViewFallback } from "@/features/catalog";

export const metadata: Metadata = {
  title: "Browse books",
  description:
    "Search and filter the PageTurn catalog by genre, price, rating and format.",
};

export default function CatalogPage() {
  return (
    <Suspense fallback={<CatalogViewFallback />}>
      <CatalogView />
    </Suspense>
  );
}
