# Architecture — Jothi Enterprises

## Shape

**Modular monolith** now, with clean module boundaries so a future split into services stays cheap.

```
Browser / Mobile  ──HTTPS──>  Angular apps (customer-web, admin-web)
                                  │ REST / JSON, JWT Bearer
                                  ▼
                         Spring Boot 3 backend
                         /api/v1  ──controllers──> services ──> repositories ──> MySQL 8
                                  │
                                  └──> Flyway migrations (schema is versioned)
```

- One seller: Jothi Enterprises. `@ManyToOne` ownership of products; no vendor table.
- All user-visible copy uses the Jothi Enterprises name.
- Authentication: BCrypt password hashes + signed JWT access tokens (`jjwt` 0.12.x).
- Authorization: Spring Security, stateless filter chain, role checks (`ROLE_CUSTOMER`,
  `ROLE_ADMIN`). Client guards are convenience only; the server is authoritative.
- API responses: `ApiResponse<T>` envelope with `success`, `message`, `data`, `errors`, `timestamp`.
- Errors: central `GlobalExceptionHandler` with stable HTTP status mapping.
- Schema: Flyway `V1__init.sql` is portable between MySQL 8 and H2 (used by the `local` profile).
- Money: `BigDecimal` / `DECIMAL(12,2)` everywhere.
- Catalogue snapshots: `order_items` stores product name, variant name, SKU, image URL and unit
  price at purchase time; later catalogue edits cannot rewrite history.

## Module map

| Package | Responsibility (current / planned) |
|---|---|
| `config` | OpenAPI, CORS, JWT properties, optional admin bootstrap |
| `security` | Security filter chain, JWT service/filter, user-details loading |
| `auth` | Register / login endpoints and DTOs (Phase 1 basic; Phase 2 expands) |
| `user` | User + role entities and repositories |
| `address` | Customer addresses (table in V1, API in Phase 3) |
| `category` | Category tree (table in V1, API in Phase 2) |
| `product` | Products, images, variants (tables in V1, API in Phase 2) |
| `inventory` | Stock and transactions (tables in V1, API in Phase 4) |
| `cart`, `wishlist`, `coupon` | Shopping features (tables in V1, APIs in Phase 3) |
| `order`, `payment`, `shipment` | Checkout, Razorpay verification, fulfilment (Phase 4) |
| `review`, `notification` | Ratings and notifications (Phase 4/5) |
| `admin` | Admin-only endpoints and reports (Phase 5) |
| `common`, `exception` | Shared response types, audit base, global error handling |

## Frontend

- Angular 22 standalone components, signals, strict TypeScript, SCSS tokens from `shared/design-tokens`.
- Canonical brand artwork lives in `shared/brand`. Angular forbids asset inputs outside an app's
  workspace root, so `scripts/sync-brand.mjs` copies it into each app's `public/brand` during
  `prebuild` / `prestart`. `shared/brand` remains the single source of truth.
- Customer app: responsive storefront with a premium herbal identity.
- Admin app: independent build and origin, protected by a client-side guard plus server-side RBAC.

## Future phases

Phase 2 (done): public catalogue with JPA Specifications for filtering, denormalised
`products.display_price` for fast price sorting/filtering (kept in sync with variants), per-product
ratings from approved reviews, availability from inventory, profile/password APIs, and Flyway V2
seed data. Phase 3 shopping; Phase 4 Razorpay/orders/inventory with webhook idempotency; Phase 5
admin; Phase 6 Ionic/Capacitor; Phase 7 tests, Docker and deployment.
