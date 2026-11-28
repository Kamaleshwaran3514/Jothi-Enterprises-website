# Zero-cost Cloudflare migration (in progress)

This folder contains the migration artifacts for hosting Jothi Enterprises entirely on Cloudflare's
permanently free plans. **Nothing here is deployed yet.**

## Completed
- Verified full backup of the H2 database and brand assets:
  `backups/zero-cost-migration-20261127-172926/`
- `generate-d1.mjs` — converts the H2 `SCRIPT` dump into SQLite/D1-compatible files.
- `schema.sql` — 29 tables with primary keys, unique constraints and foreign keys.
- `seed.sql` — 400 INSERT statements preserving all existing data.
- `verify_d1.py` — validates `schema.sql` + `seed.sql` in an in-memory SQLite database.
  Verified counts: products 33, categories 9, users 1, coupons 2, orders 0.
- `wrangler.toml` — Worker + D1 binding config with non-secret placeholders only.

## Also completed
- `src/worker.ts` — Worker API rewrite covering public catalogue, Google sign-in, profile,
  cart/wishlist/addresses/coupons, COD orders, and the admin endpoints used by the Angular apps.
  TypeScript compiles with no errors.
- Local D1 database created from `schema.sql` + `seed.sql` via Wrangler.
- `wrangler dev --local` tested:
  - `GET /api/v1/health` → UP
  - `GET /api/v1/products` → 33 products
  - `GET /api/v1/categories` → 9 categories
  - `GET /api/v1/admin/dashboard` without auth → 401
- `.dev.vars` contains local-only test values and is gitignored.

## Next steps (not yet done)
1. Create the remote D1 database: `wrangler d1 create jothi-db` and set `database_id` in `wrangler.toml`.
2. Apply `schema.sql` and `seed.sql` remotely after final verification.
3. Add real secrets with `wrangler secret put GOOGLE_CLIENT_ID` and `wrangler secret put JWT_SECRET`.
4. Update the Angular apps' API base URLs to the Worker URL and deploy to Cloudflare Pages.
5. Verify Google sign-in with the real OAuth client, then test from another device/network before any cutover.
6. Online payments are intentionally unavailable — only COD is supported on the zero-cost build.

## Cost protection
- Pages, Workers Free, D1 Free and Turnstile Free are used. **R2 is deliberately excluded** because
  Cloudflare now requires a billing profile with a payment method to activate it, and the project's
  ~23 MB of assets fit comfortably in Pages.
- No billing account, card, trial or paid subscription is used.
- If free quotas are exceeded, requests fail; they never auto-upgrade.
