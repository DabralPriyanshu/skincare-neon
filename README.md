# K-beauty store (Neon)

Next.js + Payload CMS shop. All data is stored in Neon Postgres; no local database is needed.

## First run

1. `npm install`
2. Open `.env` and fill in:
   - `DATABASE_URL`: Neon dashboard → your project → **Connect** → copy the connection string.
   - `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`: your admin login (password: at least 8 characters).
   - Stripe and SMTP keys (can be added later).
   Or leave the admin lines empty: sign up in the shop, then make that account an admin in the Neon SQL editor:
   ```sql
   INSERT INTO users_roles ("order", parent_id, value)
   SELECT COALESCE(MAX(r."order"), 0) + 1, u.id, 'admin'
   FROM users u LEFT JOIN users_roles r ON r.parent_id = u.id
   WHERE u.email = 'you@example.com'
   GROUP BY u.id
   HAVING COUNT(*) FILTER (WHERE r.value = 'admin') = 0;
   ```
   Every new account is a customer. Admins can make other customers admins under Customers & admins.
3. `npm run setup` checks the connection, creates the tables, and adds 45 products and the admin.
4. `npm run dev`
   - Shop: http://localhost:3000
   - Admin: http://localhost:3000/admin

After that, only `npm run dev` is needed. Restart it after changing `.env`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, then `npm start` | Production build and server |
| `npm run db:check` | Tests `DATABASE_URL` |
| `npm run migrate` | Creates or updates tables |
| `npm run seed` | Adds the products if the database has none; never overwrites |
| `npm run import:zkb` | Imports the client's catalogue, brands, pages and FAQ from `seed-data/zkb/` (Zürich K Beauty demo). Run `DRY_RUN=1 npm run import:zkb` first to see the plan; safe to run again |
| `npm run create-admin` | Creates the `.env` admin, or gives that account the admin role |

After changing fields in `src/collections`, run `npm run migrate:create` and then `npm run migrate`. The server never changes tables by itself in development.

## Payments

Add the Stripe **test** keys to `.env`. Test card: `4242 4242 4242 4242`, any future date, any CVC.

- **TWINT** must be turned on in Stripe (Settings → Payment methods) and needs a Stripe account that supports it.
- **Apple Pay / Google Pay** only appear on a supported device and browser, over HTTPS, on a domain registered in Stripe.
- If a shopper pays and closes the browser before returning to the shop, the payment is in Stripe but no order is created. Check Stripe for payments without an order (admin: Transactions still "pending").

## Email

With SMTP filled in, the shop sends: welcome, order confirmation, new-order alert to the store, shipped (when an order is set to Completed), and password reset. Without SMTP they are only written to the console. For Gmail, use an App password.

## Photos

Product details are in Neon. Photo files are in `media/`, so keep that folder. When hosting on a service that wipes its disk (Render, Vercel), set the Cloudinary keys and upload the photos again in the admin.

Guide for the store owner: [docs/STORE-GUIDE.md](docs/STORE-GUIDE.md)
