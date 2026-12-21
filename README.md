# PageTurn

[![CI](https://github.com/ashishbhoyar-dev/pageturn/actions/workflows/ci.yml/badge.svg)](https://github.com/ashishbhoyar-dev/pageturn/actions/workflows/ci.yml)

## Overview

PageTurn is a demo online bookstore: browse and search 40 books, filter and sort them, read a book's details, keep a wishlist, fill a cart, and check out. It is a front-end showcase, not a shop that takes money:

- **Payment, sign in and sign up are mocks.** No card is charged and no password is checked or stored.
- **There is no database.** The catalog is static data served by route handlers. The cart, wishlist, orders and "signed in" user live in the browser's `localStorage`.
- The checkout API (`POST /api/orders`) is real in one respect: it validates the order and recomputes every price on the server instead of trusting the browser.

What it does demonstrate: a typed, feature-based Next.js codebase, URL-driven filtering, accessible forms, defensive handling of untrusted storage, and an automated quality gate (unit tests, end-to-end tests, axe accessibility checks and Lighthouse).

## Screenshots

|                                                           |                                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Home page](docs/screenshots/home.png)                   | ![Catalog filtered by fantasy](docs/screenshots/catalog.png)         |
| **Home**                                                  | **Catalog** (URL-driven filters)                                     |
| ![Book detail](docs/screenshots/book-detail.png)          | ![Cart](docs/screenshots/cart.png)                                   |
| **Book detail**                                           | **Cart**                                                             |
| ![Checkout, shipping step](docs/screenshots/checkout.png) | ![Home on a phone, dark mode](docs/screenshots/home-mobile-dark.png) |
| **Checkout** (3 steps)                                    | **Phone, dark mode**                                                 |

Regenerate them with `node scripts/screenshots.mjs` while a production build is running on port 3100 (see [Quality gates](#quality-gates)).

## Tech Stack

| Area         | Choice                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Framework    | [Next.js](https://nextjs.org/) 16 (App Router, Cache Components) + React 19                     |
| Language     | TypeScript, `strict`                                                                            |
| Styling      | Tailwind CSS v4, [Base UI](https://base-ui.com/) primitives via shadcn/ui, `lucide-react` icons |
| Client state | Zustand with `persist` (cart, wishlist, orders, user), TanStack Query (server data)             |
| Forms        | React Hook Form + Zod (the same schemas run again on the server)                                |
| Unit tests   | Vitest                                                                                          |
| E2E and a11y | Playwright, `@axe-core/playwright` (WCAG 2.2 AA), Lighthouse                                    |
| Code quality | ESLint, Prettier (with the Tailwind plugin), Husky + lint-staged, GitHub Actions                |

## Getting Started

Prerequisites: Node.js 20.9+ (what Next.js 16 requires; CI uses 24) and npm.

```bash
git clone https://github.com/ashishbhoyar-dev/pageturn.git
cd pageturn
npm install
npm run dev
```

Open <http://localhost:3000>. No environment variables are needed locally.

To try the whole flow: search for "Quiet Orchard", add it to the cart, check out with the demo card `4242 4242 4242 4242` (any future expiry, any 3-digit code), then look at **Order history**.

Run the end-to-end tests (first time only, install the browser):

```bash
npx playwright install chromium
npm run test:e2e
```

They build the app and serve it on `127.0.0.1:3100`.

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

## Wishlist, Account and Order History

All three are browser-only mocks that follow the cart's pattern: a Zustand store under a versioned `localStorage` key, read in an effect after mount (so the first client render matches the server HTML), validated on load, and synced across tabs.

| Feature       | Route                  | Storage key            | What is kept                                               |
| ------------- | ---------------------- | ---------------------- | ---------------------------------------------------------- |
| Wishlist      | `/wishlist`            | `pageturn.wishlist.v1` | Book ids; prices and stock are looked up live              |
| Account       | `/sign-in`, `/sign-up` | `pageturn.user.v1`     | Name and email only. **No password is checked or stored.** |
| Order history | `/orders`              | `pageturn.orders.v1`   | Placed orders (card brand, last four digits, no CVC)       |

Because nothing is on a server, a wishlist, account or order exists only in the browser that created it. `auth-schema.ts` documents what a real integration needs: server-side authentication (OpenID Connect or SAML) and a secure, httpOnly session cookie. The cart, checkout, wishlist, order history and sign in / sign up pages are `noindex`.

Errors never show raw messages: `src/app/error.tsx`, `global-error.tsx` and `not-found.tsx` show a generic message and a retry. Next.js 16 passes `retry` (not `reset`) to error components.

## Quality Gates

| Check               | Command                                                     | What it covers                                                                                                                                   |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint, format, types | `npm run lint`, `npm run format:check`, `npm run typecheck` | ESLint, Prettier, `tsc --noEmit`                                                                                                                 |
| Unit tests          | `npm test`                                                  | Cart rules, stores, schemas, helpers (Vitest, `src/**/*.test.ts`)                                                                                |
| End-to-end          | `npm run test:e2e`                                          | Search, add to cart and checkout; axe at WCAG 2.2 AA on every page and main flow, in light, dark and phone views; keyboard focus; reduced motion |
| Lighthouse          | `node scripts/lighthouse.mjs`                               | Performance, accessibility, best practices and SEO, mobile and desktop, against a production build                                               |

To run Lighthouse or capture screenshots, build and serve the app on localhost first:

```bash
npm run build
npx next start -H 127.0.0.1 -p 3100   # in a second terminal
node scripts/lighthouse.mjs           # exits non-zero if any score is below 90
```

**Where it stands:** every audited page scored 90+ in all four categories at the last run, on mobile and desktop, from a local production build. Mobile performance moves by a few points between runs, so treat it as "usually 90+", not a guarantee. The cart, checkout and sign-in pages are deliberately `noindex`, which Lighthouse's "is crawlable" check always fails, so they are scored without SEO. Automated checks find only part of the accessibility problems: no screen reader testing has been done, and the end-to-end tests run in Chromium only. These scores were measured locally; CI does not run Lighthouse.

### Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request and on pushes to `main` or `master`, with read-only repository permissions:

1. **`verify`:** `npm ci`, `npm audit --audit-level=high`, lint, format check, typecheck, unit tests, then `npm run build`.
2. **`e2e`:** installs Chromium and runs the Playwright suite (it builds the app and serves it on `127.0.0.1`), then uploads the HTML report as an artifact.

Husky and lint-staged run ESLint and Prettier on staged files before each commit, so most problems never reach CI.

## Architecture Decisions

- **Feature modules with a public API.** Each folder in `src/features` exposes only its `index.ts`. Code that must stay on the server (for example the catalog's data) is exported from a separate `server.ts`, so it can't be pulled into a client bundle by accident. `app/` files stay thin.
- **The URL is the catalog's state.** Filters, sort and page live in the query string, so views can be shared, bookmarked and navigated with back and forward. See [Catalog](#catalog).
- **Store ids, not facts.** The cart and wishlist keep book ids and quantities. Prices, titles and stock are joined from live data on every view, so a stale entry can't show a stale price. Money is integer cents throughout.
- **Never trust the browser.** `localStorage` is validated on load and bad entries are dropped. `POST /api/orders` re-validates the payload with the same Zod schema and recomputes totals, shipping and promo itself. Error responses are generic.
- **Mocks are explicit and bounded.** Payment, auth, reviews and the catalog backend are replaceable behind small functions, and each mock says in code what a real version needs. The README lists them rather than hiding them.
- **Hydration-safe client state.** Persisted stores are read after mount, never during render, which avoids hydration mismatches. The cost is a brief loading state, so those placeholders are sized like the content that replaces them (this fixed a layout shift on the cart and checkout pages).
- **Accessibility is tested, not assumed.** axe runs against real pages and flows, and a Tab-walk test checks that focus is visible and not hidden behind the sticky header. Controls have accessible names that contain their visible text.
- **No database, on purpose.** It keeps the demo free to run and easy to deploy. The price is that data is per browser; see [Roadmap](#roadmap).

## Deployment (Vercel)

The app needs no database or secrets, so it deploys to [Vercel](https://vercel.com/) without custom configuration (Vercel detects Next.js and uses `npm run build`).

1. Push the repository to GitHub, GitLab or Bitbucket.
2. In Vercel choose **Add New... > Project**, import the repository and keep the detected **Next.js** framework preset.
3. Under **Environment Variables** add `NEXT_PUBLIC_SITE_URL` with your public origin, for example `https://pageturn.example.com` (no trailing slash). It is read at **build time** and sets canonical URLs, Open Graph tags, structured data and `/sitemap.xml`. If it is missing, those point at `http://localhost:3000`. Changing it later needs a new deployment.
4. Check the Node.js version in the project settings is 20.9 or newer (Next.js 16's minimum), then click **Deploy**.

Or from the command line:

```bash
npx vercel          # preview deployment (the first run links the project)
npx vercel --prod   # production deployment
```

After the first deployment:

- Pushes to the production branch deploy to production; every pull request gets its own preview URL.
- Preview deployments get a different origin, so their canonical URLs point at the value of `NEXT_PUBLIC_SITE_URL`. That is fine for testing, but don't index previews. Vercel adds noindex headers to previews by default.
- Vercel builds on its own, separately from GitHub Actions. To block merges on failing checks, require the **CI** workflow in the repository's branch protection rules.
- Cover images come from `picsum.photos` and are optimised by `next/image`, restricted by `images.remotePatterns` in `next.config.ts`. Replace that host when real artwork exists.
- Vercel serves over HTTPS. Because orders, carts and "accounts" live in each visitor's browser, a public deployment holds no customer data, and it must **not** be used with real payment details: the checkout is a mock.

Any host that runs Node.js 20.9+ can use `npm run build` and `npm run start` instead; see the [Next.js deployment guide](https://nextjs.org/docs/app/getting-started/deploying).

## How Agentic Tooling Was Used

This project was built with an AI coding agent, [IBM Bob](https://www.ibm.com/products/bob), working in the repository from written requests ("add a wishlist, a mock sign in / sign up UI, an order history page...") and committing in small, named steps. In practice:

- **Implementation.** The agent read the existing code, then wrote features, unit tests and Playwright tests in the project's own conventions (feature modules, Prettier, ESLint, Vitest).
- **Project guidance in the repo.** [`AGENTS.md`](AGENTS.md) warns the agent that this Next.js version differs from what it knows and points it at the docs bundled in `node_modules/next/dist/docs/`. That mattered: for example, error components receive `retry`, not `reset`. Project-level security rules (maintained and audited dependencies, localhost-only servers, no hard-coded secrets, no raw errors shown to users) were also supplied to the agent and are visible in the code and CI.
- **A verify-then-fix loop.** After changes the agent ran lint, typecheck, unit tests, a production build and the end-to-end suite, and fixed what failed before committing. The accessibility pass is the clearest example: axe first failed 17 of 39 checks, and the fixes (contrast, accessible names, focus not hidden by the sticky header, reduced motion) were driven by those results. Lighthouse findings drove the loading-state changes.
- **Measure, then keep or revert.** Not every idea helped. Marking catalog covers as high priority made mobile performance worse, so it was reverted.
- **Commit hygiene.** Husky hooks and the CI workflow check the agent's work the same way they would a person's.

Limits worth knowing: an agent can be confidently wrong, so generated code still needs human review, and automated accessibility tools catch only part of what a person using assistive technology would hit. The tests and gates above reduce that risk; they don't remove it.

## Roadmap

- [x] Home page
- [x] Catalog: book list and detail pages
- [x] Search and filters
- [x] Cart: drawer, cart page, promo code and shipping estimate
- [x] Checkout flow (payment is a mock; real payments are still to do)
- [x] Wishlist, sign in and sign up UI (mock), order history, error pages
- [x] End-to-end, accessibility and Lighthouse checks; CI
- [ ] Real authentication (server-side sessions)
- [ ] A database, so orders and wishlists follow the shopper across devices
- [ ] A payment provider using hosted fields
- [ ] Reviews: submitting reviews (display uses mock data)

## License

TBD
