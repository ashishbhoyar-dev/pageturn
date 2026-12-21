export const siteConfig = {
  name: "PageTurn",
  description: "PageTurn — an online bookstore for readers.",
  /** Public origin for canonical URLs and structured data. Set NEXT_PUBLIC_SITE_URL in production. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Where the header search form submits (`?q=`). */
  searchPath: "/catalog",
} as const;

export interface NavLink {
  label: string;
  href: string;
}

/** One link per catalog genre; the catalog page reads `?genre=`. */
export const genreLinks: readonly NavLink[] = [
  { label: "Fiction", href: "/catalog?genre=fiction" },
  { label: "Mystery", href: "/catalog?genre=mystery" },
  { label: "Science Fiction", href: "/catalog?genre=science-fiction" },
  { label: "Fantasy", href: "/catalog?genre=fantasy" },
  { label: "Romance", href: "/catalog?genre=romance" },
  { label: "History", href: "/catalog?genre=history" },
  { label: "Science", href: "/catalog?genre=science" },
  { label: "Biography", href: "/catalog?genre=biography" },
];

/** Links shown inline in the desktop header. */
export const primaryNav: readonly NavLink[] = [
  { label: "All books", href: "/catalog" },
  ...genreLinks.slice(0, 4),
];
