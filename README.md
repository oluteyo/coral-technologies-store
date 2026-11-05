# Coral Technologies Store

Official Coral Technologies e-commerce platform – online laptop, computer and electronics store.

Coral Technologies · Mithoo Mall, 2nd Floor, Shop 5 · 0714 596 891

## Stack

| Concern        | Choice                                   |
| -------------- | ---------------------------------------- |
| App            | Next.js (App Router), React, TypeScript  |
| Styling        | Tailwind CSS                             |
| Database       | Neon PostgreSQL via Drizzle ORM          |
| Admin auth     | Better Auth (admins only; customers check out as guests) |
| Product images | Cloudinary (signed uploads from the server) |
| Hosting        | Vercel, deploying from this repository   |
| Checkout       | WhatsApp first; M-Pesa Daraja prepared but disabled |

## Architecture rules

- All database access happens in server code (`src/server/**`, server actions, route handlers). No database credentials or service secrets ever reach the browser.
- Each external provider sits behind one module so it can be swapped later:
  - `src/lib/db` – database client
  - `src/lib/auth` – authentication
  - `src/lib/storage` – image storage
  - `src/lib/payments` – payment providers
  - `src/lib/whatsapp.ts` – WhatsApp links
- Prices and stock are always re-read from the database on the server before an order is created. Client-submitted prices are ignored.
- Opening WhatsApp never marks an order as sent or paid.

## Local development

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                   # http://localhost:3000
```

Quality checks run before every commit to `main`:

```bash
npm run typecheck
npm run lint
npm run build
```

## Database

Neon project `coral-technologies-store` (AWS Frankfurt, `eu-central-1`), database `coral_store`.

Two Postgres roles, on the principle of least privilege:

| Role          | Used by                        | Can do                                   |
| ------------- | ------------------------------ | ---------------------------------------- |
| `coral_owner` | migrations only (`DATABASE_URL_UNPOOLED`, local machine) | create/alter tables |
| `coral_app`   | the running app (`DATABASE_URL`, local + Vercel) | read/write rows; no schema changes, no access to migration history |

Only `coral_app` credentials are stored in Vercel.

Two Neon branches (separate copies of the database):

| Neon branch | Used by | Contents |
| ----------- | ------- | -------- |
| `main` | production site (`main` git branch) | real shop data only |
| `preview` | Vercel preview deployments (all other git branches) | real schema + clearly labelled sample products |

`drizzle/seed/preview-sample-products.sql` loads the sample products. **Run it only on the `preview` branch.** Every sample row has `is_sample = true`; the storefront labels them "Sample listing" and never shows them in production, even if one reached the live database by mistake.

### Catalogue rules enforced by the database

- Prices are whole Kenya shillings (`integer`); a "was" price must be higher than the current price.
- Stock is never edited directly: adding a row to `inventory_movements` updates `products.stock_quantity` (trigger), and stock can never go below zero.
- `inventory_movements` is append-only; mistakes are corrected with an `adjustment` movement.
- Product search uses a generated `tsvector` column with a GIN index.

### Orders (WhatsApp checkout)

- The cart lives in the browser (`localStorage`) and holds only product IDs and quantities. Prices and stock are always fetched live.
- Orders are created only by the database function `create_order` (migration 0004). It reads real prices, stock and the delivery fee itself; the browser never sends prices. Customer, order and items are written in one transaction.
- The function refuses: unknown or unpublished products, more than in stock, quantities outside 1–10, delivery without a location, a total the customer didn't see (`price_changed`), and more than 5 orders per phone or 20 per network in 15 minutes.
- Delivery is a flat fee from `store_settings.delivery_fee_kes` (KES 550); collection is free.
- Placing an order does **not** reduce stock. Stock drops when staff confirm the order (Stage 5), so unsent WhatsApp orders never hide stock.
- New orders are `pending` and `unpaid`. Opening WhatsApp is never treated as confirmation or payment.
- Customers see their order at `/order/<private token>`. Only a SHA-256 hash of the token is stored; the order reference alone can't open an order.

### Payments

Online payment is **off**. `src/lib/payments` defines the provider interface and the `payments` table is ready for M-Pesa Daraja (STK Push, callbacks, reconciliation). Nothing is processed until real credentials are configured and `MPESA_ENABLED=true`; see `src/lib/payments/index.ts`.

Changing the schema:

```bash
# 1. edit files in src/lib/db/schema/
npm run db:generate -- --name short_description   # writes SQL to drizzle/migrations/
# 2. read the generated SQL, then apply it
npm run db:migrate
```

Migration files are committed; never edit one that has already been applied.

`GET /api/health` returns `{"status":"ok","database":"ok"}` when the deployed app can reach the database.

## Branches

- `main` – production; every push deploys to the live site.
- `feature/*` – work in progress; each push gets a Vercel preview URL.

## Build stages

1. Project infrastructure and structure ✓
2. Design system, navigation, homepage ✓
3. Database, catalogue, search and product pages ✓
4. Cart, checkout, WhatsApp handoff, order storage ← in review
5. Admin authentication, dashboard, inventory, orders
6. Security review, testing, performance, launch
