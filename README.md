# PageTurn

An eCommerce bookstore built with Next.js (App Router), TypeScript (strict), Tailwind CSS v4 and shadcn/ui.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router) + React
- TypeScript with `strict` mode
- Tailwind CSS v4
- shadcn/ui
- Zustand (cart and orders, persisted to `localStorage`), TanStack Query (server data), React Hook Form with Zod (forms and validation)
- Vitest (unit tests)
- ESLint + Prettier
- Husky + lint-staged (pre-commit checks)

## Getting Started

Prerequisites: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Scripts

| Script                 | Description                      |
| ---------------------- | -------------------------------- |
| `npm run dev`          | Start the dev server             |
| `npm run build`        | Create a production build        |
| `npm run start`        | Serve the production build       |
| `npm run lint`         | Run ESLint                       |
| `npm run lint:fix`     | Run ESLint with auto-fix         |
| `npm run typecheck`    | Run the TypeScript compiler      |
| `npm test`             | Run the unit tests (Vitest)      |
| `npm run test:watch`   | Run Vitest in watch mode         |
| `npm run format`       | Format all files with Prettier   |
| `npm run format:check` | Check formatting without writing |

## Project Structure

```text
src/
├── app/            # Routes, layouts, and pages (App Router) — thin, composes features
├── components/
│   ├── ui/         # shadcn/ui primitives
│   └── layout/     # Shared layout pieces (header, footer, ...)
├── config/         # Site-wide constants and configuration
├── features/       # Feature modules (one folder per domain)
│   ├── catalog/    # Browse books, categories, book detail
│   ├── search/     # Search and filtering
│   ├── cart/       # Shopping cart
│   ├── checkout/   # Checkout and payment
│   ├── orders/     # Order history and tracking
│   ├── auth/       # Sign in / sign up / session
│   └── reviews/    # Ratings and reviews
├── hooks/          # Shared hooks
├── lib/            # Shared utilities (e.g. `cn`)
└── types/          # Shared types
```

Each feature module has the same layout:

```text
features/<name>/
├── api/            # Data fetching, server actions
├── components/     # Feature-specific UI
├── hooks/          # Feature-specific hooks
├── types/          # Feature-specific types
└── index.ts        # Public API of the feature
```

### Conventions

- Import a feature only through its `index.ts` (e.g. `@/features/cart`), not its internals.
- Features should not import from each other's internals; shared code goes in `components/`, `hooks/`, `lib/` or `types/`.
- Files in `app/` stay thin and compose feature components.

## Design Tokens and Theming

All tokens live in [`src/app/globals.css`](src/app/globals.css) and are exposed as Tailwind utilities.

| Group      | Tokens                                                                                                                  | Example utilities                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Color      | `brand-50…950` scale (burgundy); semantic `background`, `foreground`, `primary`, `muted`, `accent`                      | `bg-primary`, `text-muted-foreground`   |
| Typography | `font-sans` (Geist), `font-serif` / `font-heading` (Source Serif 4), `font-mono`; fluid `text-display`, `text-headline` | `font-heading`, `text-display`          |
| Spacing    | `gutter` (16 → 24 → 32px at `md` / `xl`), `section` (fluid 40–80px), `header` (4rem), `max-w-page` (80rem)              | `px-gutter`, `py-section`, `max-w-page` |

- Semantic colors are defined for light (`:root`) and dark (`.dark`); use them instead of raw brand shades in components.
- Dark mode toggles a `dark` class on `<html>`. An inline script in the root layout applies the saved choice (or the system preference) before first paint to avoid a flash.

## Layout

Mobile-first; tested at 360, 768, 1024 and 1440px.

| Viewport | Header                                                                      |
| -------- | --------------------------------------------------------------------------- |
| `< md`   | Two rows: menu, logo, actions / full-width search                           |
| `md`     | One row: menu, logo, search, actions                                        |
| `lg`+    | Inline genre links replace the hamburger; the menu opens a Sheet below `lg` |

## Home Page

[`src/app/page.tsx`](src/app/page.tsx) composes the `home` feature: a hero, three book sections (featured, new arrivals, bestsellers) and genre tiles.

- Sections fetch `GET /api/books?collection=<name>` through `useBooks`. Each has its own skeleton, error (with retry) and empty state, so one failure doesn't take down the page.
- `BookCard` (`features/catalog`) shows a `next/image` cover, star rating, price, format and an add-to-cart button. `BookCardSkeleton` matches its dimensions so loading doesn't shift the layout.
- Collections are curated id lists in `features/catalog/data/collections.ts`; the `Book` model has no featured/new/bestseller flags. A collection keeps its curated order unless `sort` is passed.
- The cart is a client store in `features/cart/store` backed by `localStorage` (validated on load, synced across tabs). A line is capped at 10 units or the book's stock, whichever is lower.
- Cover images are restricted to `picsum.photos/seed/pageturn-*/600/900` in `next.config.ts`. Change `images.remotePatterns` when a real image host is added.

## Catalog

[`/catalog`](src/app/catalog/page.tsx) lists books with search, filters, sorting and pagination (12 per page). The header search bar submits to `/catalog?q=…`.

**The URL is the state.** Every control reads from and writes to the query string, so views can be bookmarked, shared and navigated with back/forward.

| Param                  | Values                                                                        |
| ---------------------- | ----------------------------------------------------------------------------- |
| `q`                    | Search text (max 100 characters)                                              |
| `genre`, `format`      | Comma-separated lists, e.g. `genre=fantasy,mystery`                           |
| `minPrice`, `maxPrice` | Numbers from 0 to 10000 (reversed values are swapped)                         |
| `minRating`            | `4.5`, `4`, `3.5` or `3`                                                      |
| `sort`                 | `title-asc` (default), `title-desc`, `price-asc`, `price-desc`, `rating-desc` |
| `page`                 | 1-based; past the last page it redirects to the last page                     |

- Parsing is lenient (`lib/catalog-params.ts`): invalid values are dropped rather than raising errors, and the canonical query omits defaults. The API still validates everything again on the server.
- Search is debounced by 300ms (Enter commits immediately) and replaces the history entry, so typing doesn't fill the back stack. Price inputs debounce at 400ms and show an inline error; invalid input never reaches the URL. Checkbox, radio and sort changes push history. Any change except paging resets to page 1.
- Below `lg` the filters open in a bottom sheet with an active-filter count and a "Show N books" button; from `lg` up they sit in a sticky sidebar.
- States: skeleton while loading, an error with retry, and an empty state with "Clear search and filters". The result count is a polite live region.

## Book Detail Page

[`/books/[id]`](src/app/books/[id]/page.tsx) shows the cover, title, author, rating, price and stock, a quantity selector with add to cart, the description and details (including ISBN-13), reader reviews and four related books. Every book card links here.

- All 40 books are prerendered with `generateStaticParams`; unknown ids call `notFound()` and render [`not-found.tsx`](src/app/not-found.tsx) with `noindex`.
- **SEO:** `generateMetadata` sets the title, description, canonical URL, Open Graph (`og:type=book`, ISBN, author, cover) and Twitter card. `metadataBase` comes from `siteConfig.url`; set `NEXT_PUBLIC_SITE_URL` to the real origin in production (it defaults to `http://localhost:3000`). `/sitemap.xml` lists the home page, catalog and every book.
- **Structured data:** a schema.org `Book` JSON-LD block (author, ISBN, format, `Offer` with price and availability, `AggregateRating` and `Review`s) built by `buildBookJsonLd`. `serializeJsonLd` escapes `<` so book text can never close the script tag.
- **Quantity:** typed values are clamped to 1 to min(10, stock). `addItem(book, quantity)` caps the cart line the same way and reports `"limit"` when nothing more can be added.
- **Related books:** same genre first, best rated first, topped up with the best rated overall (`getRelatedBooks`).
- **Reviews:** there is no review backend yet, so `features/reviews` generates five deterministic mock reviews per book (seeded from the id, ratings that average to the book's rating). Replace `getReviewsForBook` when a real source exists.

## Cart

State lives in a [Zustand](https://zustand.docs.pmnd.rs/) store with the `persist` middleware (`features/cart/store/cart-store.ts`). The browser sees two views of it: a **drawer** (the header cart button on every page except `/cart`) and the full [`/cart`](src/app/cart/page.tsx) page.

- **What is stored:** only `{ lines: [{ bookId, quantity }], promoCode, region }` under the `pageturn.cart.v1` key (format version 2). Prices, titles and stock are never stored; `useCartView` joins the lines with live book data from `/api/books/[id]`, so a stale cart can't show a stale price.
- **Hydration:** the saved cart is read in an effect (`CartSync`, mounted in the root layout) rather than during render, so the first client render matches the server HTML. `hydrated` is false until then and the cart page shows a skeleton. `CartSync` also re-reads storage on `storage` events, which keeps tabs in sync.
- **Untrusted storage:** everything read back is validated field by field (`parsePersistedCart`). Bad entries are dropped, quantities are clamped, unknown promo codes and regions are reset, and a corrupt or blocked `localStorage` leaves the cart empty rather than crashing. The first (v1) format, a bare array of lines, is migrated automatically.
- **Rules** are pure functions in `lib/cart-logic.ts` (no React or storage), and money is integer cents:
  - A line is capped at 10 units or the book's stock, and a cart holds at most 50 lines.
  - If stock drops below the saved quantity the line is lowered and the shopper is told; out-of-stock and removed books stay visible but are left out of the total.
  - **Shipping estimate** (flat rate per region, free over a threshold measured after discounts): United States $4.99, free from $35.00; Canada $9.99, free from $75.00; rest of world $19.99, never free. Carts with only e-books and audiobooks ship free of charge.
  - **Promo codes** (demo, checked on the client only): `WELCOME10` is 10% off, `SAVE5` is $5.00 off orders of $25.00 or more, and `FREESHIP` removes the shipping charge. Taxes are calculated at checkout. A real checkout must recompute totals and re-validate the code on the server.
- **Tests:** `npm test` runs Vitest. `cart-logic.test.ts` covers quantities, adding and capping, sanitising stored data, promo codes, shipping and totals. `cart-store.test.ts` runs the real store against an in-memory `Storage`: persistence, rehydration, cross-tab changes, the v1 migration, hostile storage and storage that throws.
- **Checkout** is a link to `/checkout` (disabled while prices load, fail, or nothing is purchasable).

## Checkout

`/checkout` is a three-step flow (**Shipping, Payment, Review**) built with React Hook Form and Zod, ending at `/checkout/confirmation/[orderId]`.

- **Validation** lives in [`checkout-schema.ts`](src/features/checkout/lib/checkout-schema.ts) and runs twice: in the forms, and again on the server. Postal codes and states are checked per country, card numbers with the Luhn check, expiry as `MM/YY` not in the past, CVC 3 digits (4 for Amex). Card numbers and expiry format as you type.
- **Server:** `POST /api/orders` validates the whole payload, recomputes every price, the promo and shipping from the catalog (the browser's totals are never trusted), and refuses with `409` if the total the shopper saw no longer matches, an item is unavailable, or the promo is invalid. Errors are generic and never echo submitted values. Order ids come from `crypto.randomUUID`.
- **Payment is a mock.** No card is charged and there is no payment provider. Use `4242 4242 4242 4242` with any future expiry and any 3-digit code. `4000 0000 0000 0002` is declined and `4000 0000 0000 9995` has insufficient funds. A real integration must use the provider's hosted fields so card data never reaches this app.
- **Privacy:** the card number and CVC are never stored, put in the URL or logged; an order keeps only the card brand, last four digits and cardholder name. Orders are kept in `localStorage` (`pageturn.orders.v1`, validated on load) because there is no database yet, so they exist only in the browser that placed them.
- **Accessibility:** a stepper with `aria-current="step"`, focus moves to the step heading on change, a focused error summary links to each invalid field, every field has a label, `aria-invalid`, `aria-describedby` and an `autocomplete` token, and everything works from the keyboard. On small screens the summary is a collapsible panel; from `lg` it is a sticky sidebar.

## Code Quality

- Husky runs `lint-staged` on every commit (ESLint + Prettier on staged files).
- Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run format:check` before opening a PR.

## Roadmap

- [x] Home page
- [x] Catalog: book list and detail pages
- [x] Search and filters
- [x] Cart: drawer, cart page, promo code and shipping estimate
- [x] Checkout flow (payment is a mock; real payments are still to do)
- [ ] Authentication
- [ ] Orders
- [ ] Reviews: submitting reviews (display uses mock data)

## License

TBD
