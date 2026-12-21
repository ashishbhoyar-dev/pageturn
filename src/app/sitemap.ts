import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { bookPath } from "@/features/catalog";
import { getAllBookIds } from "@/features/catalog/server";

export default function sitemap(): MetadataRoute.Sitemap {
  const abs = (path: string) => new URL(path, siteConfig.url).toString();
  return [
    { url: abs("/") },
    { url: abs("/catalog") },
    ...getAllBookIds().map((id) => ({ url: abs(bookPath(id)) })),
  ];
}
