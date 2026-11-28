# Phase 2 verification report

## Builds and tests

| Command | Result |
|---|---|
| `mvn clean verify` (backend) | ✅ BUILD SUCCESS — 5 tests pass (context, auth ×3, product service) |
| `npm.cmd run build` (customer-web) | ✅ 389.06 kB initial, 97.34 kB transfer |
| `npm.cmd test -- --watch=false` (customer-web) | ✅ 2 files, 4 tests pass |
| `npm.cmd run build` (admin-web) | ✅ 318.68 kB initial |
| `npm.cmd test -- --watch=false` (admin-web) | ✅ 1 test pass |

Flyway applied V1 and V2 cleanly on H2 (local profile).

## API checks (port 8081, local profile)

| Check | Result |
|---|---|
| `GET /categories` | 5 categories, `Powders` has 2 products |
| `GET /products?page=0&size=3` | 6 total, 2 pages, price 399.00, `inStock: true` |
| `GET /products?q=neem` | 1 result — Cold-Pressed Neem Oil |
| `GET /products?category=powders` | 2 results |
| `GET /products?sort=price-asc` | Tulsi (199) then Turmeric (229) |
| `GET /products/featured`, `/best-sellers`, `/new-arrivals` | 4 / 6 / 3 items |
| `GET /products/{slug}` | detail with image, variant, quantity 40, `imageUrl` |
| Unknown slug | HTTP 404 |
| `GET /users/me` without token | HTTP 403 |
| Register → `GET /users/me` with JWT | correct email, name, ROLE_CUSTOMER |
| `PUT /users/me` | name and phone updated |
| `PUT /users/me/password` | success; login with new password succeeds |

## Files added / changed

- Backend: category/product/inventory/review entities, repositories, DTOs, services, controllers;
  `V2__seed_catalogue.sql`; public GET access for catalogue; `ProductServiceTest`.
- Customer web: real `ProductService`, profile APIs + JWT interceptor, `/products`, `/product/:slug`,
  `/profile`, auth guard, header search, linked categories, clickable product cards,
  `ProductService` spec. Phase 1 demo catalogue retired.

## Notes

- `products.display_price` is denormalised for sorting/filtering; Phase 5 product management must
  keep it in sync with the active variant price.
- Ratings use approved reviews only; the seeded catalogue has none yet, so cards show "New".
- Run the **new** backend build before testing the new pages — an old Phase 1 server on port 8080
  does not have these endpoints.
