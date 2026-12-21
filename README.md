# PageTurn

An eCommerce bookstore built with Next.js (App Router), TypeScript (strict), Tailwind CSS v4 and shadcn/ui.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router) + React
- TypeScript with `strict` mode
- Tailwind CSS v4
- shadcn/ui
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

## Code Quality

- Husky runs `lint-staged` on every commit (ESLint + Prettier on staged files).
- Run `npm run lint`, `npm run typecheck` and `npm run format:check` before opening a PR.

## Roadmap

- [ ] Catalog: book list and detail pages
- [ ] Search and filters
- [ ] Cart
- [ ] Checkout and payments
- [ ] Authentication
- [ ] Orders
- [ ] Reviews

## License

TBD
