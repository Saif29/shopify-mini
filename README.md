# Shopify Mini

Mini e-commerce platform with admin product management and a public storefront. Built with React 19, TypeScript, Redux Toolkit + RTK Query, and JSON Server as the mock backend.

## Setup

```bash
npm install
cp .env.example .env   # optional — only needed for Cloudinary image uploads
```

If you skip the `.env` step, the admin product form falls back to a local file picker that stores images as data URLs.

## Run

Two processes need to be running at the same time:

```bash
npm run server   # JSON Server on http://localhost:3001
npm run dev      # Vite app  on http://localhost:5173
```

Open `http://localhost:5173` — the app lands on `/store`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run server` | JSON Server backed by `db.json` |
| `npm run build` | Type-check + production build |
| `npm run test` | Run Vitest |
| `npm run lint` | ESLint |

## Routes

| Path | Description |
|---|---|
| `/store` | Storefront — search, filter, paginated grid |
| `/store/products/:id` | Product detail with variant selector |
| `/store/cart` | Cart |
| `/admin/products` | Product list |
| `/admin/products/new` | Create product |
| `/admin/products/:id/edit` | Edit product |
| `/admin/products/:id/variants` | Variant types, values, permutation table |

## Stack

React 19 · TypeScript · Vite · Redux Toolkit + RTK Query · React Router 7 · React Hook Form + Zod · Tailwind CSS · Vitest + React Testing Library · JSON Server.

## Architectural notes & tradeoffs

### Folder structure

```
src/
  components/   ui primitives + admin/storefront shells
  pages/        route components, code-split via React.lazy
  services/     RTK Query (products) + cart fetch wrapper
  store/        Redux store + cart/ui slices
  hooks/        useCart, usePagination
  types/        shared TS types
  utils/        permutation generation, schemas, error helpers, ids
  test/         setup + tests
```

- API calls live in `services/`. Components never call `fetch` directly.
- All types in `types/index.ts`. No `any`.
- Every page is lazy-loaded; each route ships its own chunk.

### Variant permutations

Adding/removing variant types regenerates the cartesian product of all option values. The merge logic in `utils/variants.ts` matches surviving combinations by their options key, so existing SKU / stock / price / enabled state is preserved across regenerations. Removed combinations are dropped; new ones get auto-generated SKUs.

### Optimistic UI with rollback

All admin mutations (`create`, `update`, `delete`) and all cart actions update local state immediately, then sync to the API. On failure, the previous state is restored and an inline error surfaces.

- Admin mutations use RTK Query's `onQueryStarted` to patch the products cache directly. No `invalidatesTags`, so navigating back from a form does not trigger a refetch — instant transition, no skeleton flash.
- Cart actions in `useCart` snapshot the items, dispatch the Redux change, then call `cartService`. On rejection they `setItems(snapshot)` and emit a `cartError`.

### Cart persistence

Cart is `localStorage`-first; the `/cart` endpoint is best-effort sync, not source of truth. This keeps the cart available offline and avoids modeling anonymous-user identity in JSON Server.

### URL-driven view state

Pagination, search, and category filters all live in the URL via `useSearchParams`. When linking from a list to a detail/edit page, the originating URL is passed via `location.state.from`, so back/save/cancel return to the exact same view (same page number, same filters).

### Error handling

`utils/error.ts` extracts useful messages from RTK Query errors, native `Error`s, and the custom `CartRequestError`. Special-cases include `FETCH_ERROR` (server unreachable) and HTTP 413 (payload too large). All admin pages and the cart show the real server message instead of a hardcoded fallback.

### Image uploads

The admin product form uses the Cloudinary upload widget when `.env` is configured. If it isn't, it falls back to a local file picker that reads files as data URLs and stores them inline on the product. The fallback is bound at 2 MB per image to avoid bloating `db.json`.

### Inventory cap

Cart actions clamp quantity to `variant.stock`. Disabled or out-of-stock variants cannot be added or selected.

### Misc tradeoffs

- `db.json` is excluded from Vite's file watcher so JSON Server writes don't trigger HMR reloads during admin mutations.
- Tailwind's class-based dark mode is synced to `localStorage` and `document.documentElement`.

## Tests

20 tests covering variant utilities, the cart slice (including stock cap and disabled-variant guards), the cart integration flow, and the optimistic rollback path on cart removal failure. Run with `npm run test`.
