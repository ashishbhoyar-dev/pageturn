export const siteConfig = {
  name: "PageTurn",
  description: "PageTurn — an online bookstore for readers.",
  /** Where the header search form submits (`?q=`). Moves to the catalog route once it exists. */
  searchPath: "/",
} as const;

export interface NavLink {
  label: string;
  href: string;
}

/** One link per catalog genre; the catalog page will read `?genre=`. */
export const genreLinks: readonly NavLink[] = [
  { label: "Fiction", href: "/?genre=fiction" },
  { label: "Mystery", href: "/?genre=mystery" },
  { label: "Science Fiction", href: "/?genre=science-fiction" },
  { label: "Fantasy", href: "/?genre=fantasy" },
  { label: "Romance", href: "/?genre=romance" },
  { label: "History", href: "/?genre=history" },
  { label: "Science", href: "/?genre=science" },
  { label: "Biography", href: "/?genre=biography" },
];

/** Links shown inline in the desktop header. */
export const primaryNav: readonly NavLink[] = [
  { label: "All books", href: "/" },
  ...genreLinks.slice(0, 4),
];
