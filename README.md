# Indian Bazaar

Indian Bazaar is a fictional commercial storefront built with Next.js, TypeScript, Tailwind CSS, Express, Prisma, and PostgreSQL. It provides a complete local shopping and account-management workflow with simulated payments.

## Storefront features

- Responsive home page with categories, featured products, promotions, and search
- Ten Indian grocery and handloom products with local real photographs
- Indian rupee (INR) pricing across the catalog, cart, checkout, admin, and invoices
- Product listing with category, price, text, and sorting filters
- Product details, ratings, and customer reviews
- Persistent cart, wish list, saved addresses, and order history
- Checkout with shipping, billing, coupons, a server-calculated order summary, simulated payment, and confirmation
- Registration, login, logout, profile editing, password changes, and printable invoices
- Administrator management for users, products, orders, coupons, reviews, and store statistics
- About, Contact, FAQ, Privacy, and Terms pages

All products, people, orders, and payments are fictional. No real payment is processed and no card details are collected. Product photograph sources and attribution links are listed in `frontend/public/products/IMAGE_CREDITS.md`.

## Local requirements

- Node.js 20 or newer and npm
- No container runtime or separate PostgreSQL installation is required for the default quick start

The services and database bind to loopback addresses by default. Keep this demonstration on your own machine and do not expose it to an untrusted network.

## Quick start

Open the project folder in VS Code and run this one command in the integrated terminal:

```bash
bash start.sh
```

The launcher installs missing dependencies, starts a private loopback PostgreSQL database, creates local environment files, applies migrations, loads the fictional demo data, and starts the storefront, API, and controlled local service. Press **Ctrl+C** to stop all services, including the database.

The storefront opens at `http://127.0.0.1:3000`. To preserve database records instead of restoring the fictional demo data, use `SKIP_SEED=1 bash start.sh`.

### Optional: use an existing PostgreSQL database

Provide `DATABASE_URL` when invoking the launcher, or use `USE_EXTERNAL_DATABASE=1 bash start.sh` to use the connection in `backend/.env`. The default command does not need either option.

## Fictional demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@northstar.test` | `Admin123!Demo` |
| Customer | `user@northstar.test` | `User123!Demo` |

Use fictional details only. The seed command can be run again to restore the demo catalog and sample records.

## Verification

```bash
cd backend
npm run typecheck
npm test
npm run build

cd ../frontend
npm run typecheck
npm run build
```

For a running local stack, `./scripts/smoke-test.sh` checks the API, database, catalog, controlled mock service, and frontend.

## Project layout

```text
backend/       Express API, Prisma schema, migrations, and tests
frontend/      Next.js storefront and administrator interface
mock-internal/ Controlled loopback fictional service

```

See `CONTRIBUTING.md` for development conventions and `database/README.md` for database details.
