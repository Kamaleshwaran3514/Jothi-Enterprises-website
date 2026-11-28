# Jothi Enterprises — E-Commerce Platform

> Single-seller, multi-platform commerce platform for **Jothi Enterprises** (herbal & natural products, India).
> All products are owned and sold by Jothi Enterprises. There is no seller marketplace / multi-vendor registration.

**Status:** Phase 1 of 7 implemented (foundation). See [Phase status](#phase-status).

---

## Repository layout

```
jothi-enterprises/
├── backend/                  # Java 21 / Spring Boot 3 modular monolith (REST API at /api/v1)
│   └── src/
│       ├── main/java/com/jothienterprises/...
│       └── main/resources/db/migration/V1__init.sql
├── apps/
│   ├── customer-web/         # Angular 22 customer storefront (:4200)
│   ├── admin-web/            # Angular 22 protected admin dashboard (:4201)
│   └── mobile/               # Ionic Angular + Capacitor — Phase 6 (README placeholder)
├── shared/
│   ├── brand/                # Canonical logo + product artwork (single source of truth)
│   └── design-tokens/        # Shared SCSS design tokens
├── scripts/
│   └── sync-brand.mjs        # Copies shared/brand into both apps before build/serve
├── infrastructure/           # docker-compose for MySQL 8 + local services
├── docs/                     # Architecture, environment variables, verification notes
├── .env.example              # Template for ALL credentials — copy to .env, never commit .env
├── AGENTS.md                 # Conventions for AI agents / contributors
└── README.md
```

Backend package structure (`com.jothienterprises`): `config`, `security`, `auth`, `user`, `address`,
`category`, `product`, `inventory`, `cart`, `wishlist`, `coupon`, `order`, `payment`, `shipment`,
`review`, `notification`, `admin`, `common`, `exception`. Future modules are represented by
`package-info.java` placeholders so the intended boundaries are explicit.

---

## Prerequisites

| Tool | Required version | Notes |
|---|---|---|
| JDK | 21 | `java -version` must report 21 |
| Maven | 3.9+ | Or use the included `mvnw` wrapper once generated |
| Node.js | 22.22+ / 24.15+ / 26+ | Angular 22 requirement (Node 26 verified) |
| npm | 8+ | 11 verified |
| MySQL | 8.0+ | Only for the `mysql` profile; local profile uses in-memory H2 |
| Git | any recent | For version control (not required to build) |

> **Heads-up (this machine):** Node is at `C:\Program Files\nodejs` (not on `PATH`); JDK 21 is at
> `C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot`; Maven 3.9.9 was installed manually at
> `D:\opencode\tools\apache-maven-3.9.9` (winget has no Apache Maven package). In PowerShell you must
> quote the Spring profile flag: `'-Dspring-boot.run.profiles=local'`, and use `npm.cmd` instead of
> `npm` if script execution is disabled. See
> [docs/phase-1-verification.md](docs/phase-1-verification.md) for exact commands and status.

---

## Quick start

### 1. Environment variables

```bash
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` and supply real values. **Never commit `.env` or real keys.**
Full reference: [docs/environment-variables.md](docs/environment-variables.md).

### 2. Backend

```bash
cd backend
# MySQL profile (default) — requires MySQL 8 running and DB_* variables set
mvn spring-boot:run

# Local profile — in-memory H2, no MySQL needed (great for first run)
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

- API base: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Health: `http://localhost:8080/api/v1/health`

### 3. Customer website

```bash
cd apps/customer-web
npm install
npm start          # http://localhost:4200
npm run build      # production bundle in dist/
```

### 4. Admin website

```bash
cd apps/admin-web
npm install
npm start          # http://localhost:4201
npm run build
```

Authentication is **Google-only** on both websites. There are no passwords, OTPs, authenticator
codes or magic links, and no demo accounts. Both apps use one endpoint,
`POST /api/v1/auth/google/verify`: the backend verifies the Firebase ID token with the Admin SDK,
then assigns roles from the server. The single Gmail in `JOTHI_ADMIN_GOOGLE_EMAIL` becomes the
administrator; every other Google account automatically gets a `ROLE_CUSTOMER` profile. Admin APIs
are additionally protected by server-side role checks. Firebase identity persists on-device for
automatic re-sign-in. Setup: `docs/firebase-authentication.md` and `scripts/setup-firebase.ps1`.

### 5. One-command development stack (Windows PowerShell)

```powershell
# Start backend + SMTP catcher + all three web apps, with health checks
D:\opencode\jothi-enterprises\scripts\dev\start-all.cmd

# Show service state
D:\opencode\jothi-enterprises\scripts\dev\status.cmd

# Stop only these development services
D:\opencode\jothi-enterprises\scripts\dev\stop-all.cmd
```

The `.cmd` wrappers bypass the machine's disabled PowerShell script execution policy. Individual
launchers are in `scripts/dev/` (backend, smtp, customer, admin, mobile). Local data persists in
`backend/data/jothi-local.mv.db`; stopping services never deletes customer data. MySQL 8 is not
installed locally, so the local profile uses file-backed H2. See `docs/deployment.md` for MySQL/Docker.

### 6. Run directly from PowerShell (`start.ps1`)

You do not need OpenCode's preview or dashboard to run the app.

1. Open Windows PowerShell.
2. Navigate to the project directory: `cd D:\opencode\jothi-enterprises`
3. Run: `.\start.ps1`
4. Wait for `Application is ready!`; the script prints the real localhost URLs, for example
   `http://localhost:4200` (customer) and `http://localhost:4201` (admin). Chrome opens the customer
   site automatically — if it does not, paste the displayed URL into Chrome manually.
5. Press **Ctrl+C** in that PowerShell window to stop the backend and both frontends cleanly.

The script reads the ports from the project configuration, checks they are free, waits for each
server to become ready, and streams startup logs to the console. Logs are also saved under
`logs\start\`. It never prints environment secrets. Add `-NoBrowser` to skip launching Chrome.

### 7. Production deployment

The live storefront and admin console are deployed on Cloudflare Pages at
`https://jothi-customer.pages.dev` and `https://jothi-admin.pages.dev`, backed by the
`jothi-api` Worker and the persistent `jothi-db` D1 database. See `docs/cicd.md` for the
GitHub Actions CI/CD setup and `docs/production-deployment.md` for the older Firebase/Cloud Run
option (not used by the live zero-cost deployment).

### 8. MySQL with Docker (optional)

```bash
docker compose -f infrastructure/docker-compose.yml up -d mysql
```

---

## Phase status

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, branding, homepage, auth UI, backend skeleton, Swagger, docs | ✅ Implemented & verified (all builds/tests pass) |
| 2 | Profiles, categories/products, search/filters/pagination, seeded catalogue | ✅ Implemented & verified |
| 3 | Cart, wishlist, coupons, checkout, addresses | ✅ Implemented & verified (checkout preview only) |
| 4 | Razorpay, payment verification, orders, inventory, shipments, refunds | ✅ Implemented (live Razorpay requires credentials) |
| 5 | Admin management screens + analytics (products, orders, customers, coupons, reviews, categories, inventory, payments, refunds, reports) | ✅ Implemented & verified |
| 6 | Ionic Angular + Capacitor Android/iOS apps | ✅ Android implemented; iOS on macOS |
| 7 | Docker, prod profile, logging, deployment docs | ✅ Configured (Docker not testable here) |
| 8 | Cloudflare production deployment + GitHub Actions CI/CD | ✅ Production live & verified; workflows prepared, awaiting GitHub push/secrets |

Phase 6 highlights:

- Ionic Angular 9 + Capacitor 8 mobile app in `apps/mobile`, using the same `/api/v1` backend and
  Jothi Enterprises branding. Native Android project generated; iOS must be added on macOS.
- Tabs for Home, Shop, Cart, Orders and Profile; product detail, wishlist, address creation,
  checkout with Razorpay, order tracking, invoice download, cancellation and refund requests.
- Capacitor Push Notifications initialised only on native devices after permission is granted;
  Firebase files are deployment configuration, not source code.
- `src/environments/environment.ts` must point to a reachable backend (emulator `10.0.2.2`, device
  LAN IP, or production HTTPS). See `apps/mobile/README.md`.

Phase 5 highlights:

- Server-enforced RBAC: every `/api/v1/admin/**` endpoint requires `ROLE_ADMIN` (`@PreAuthorize` +
  method security). Customer JWTs receive HTTP 403.
- Admin console pages: live analytics dashboard, product/catalogue management with stock adjustments,
  order fulfilment (status, shipment, Razorpay refund processing), customers, coupons and reviews.
- Admin API calls use the admin JWT via a dedicated interceptor; the client guard is only a UX aid.

Phase 4 highlights:

- Orders with immutable item snapshots, server-side pricing, stock reservation and a full audit of
  inventory movements; cancellations release stock.
- Real Razorpay order creation when `RAZORPAY_ENABLED=true` with valid keys; otherwise orders are
  saved as `PENDING_PAYMENT` and the UI states clearly that no payment was taken.
- **Cash on Delivery (COD)** is available at checkout on the website and in the mobile app. COD orders
  are confirmed with `status=PROCESSING`, `paymentStatus=PENDING_COD` and `paymentMethod=COD` — no
  online payment or signature is claimed. Admin shipment is allowed for confirmed COD orders.
- Payment signature verification (`order_id|payment_id` HMAC-SHA256) and webhook signature
  verification with a unique event ledger for idempotency. Orders become paid **only** after a
  verified server-side event.
- Customer order history, detail with tracking, PDF invoice download, cancellation and refund
  requests. Refund processing itself is an admin task in Phase 5.

Phase 3 highlights:

- Address book, cart (server-side stock checks and totals), wishlist, coupon validation and a
  checkout summary endpoint that computes subtotal/discount/delivery/GST on the server.
- Storefront pages: `/addresses`, `/cart`, `/wishlist`, `/checkout`; working add-to-cart and
  wishlist buttons on product cards; header badges.
- **No order is created and no payment is taken** — `paymentStage: PAYMENT_INTEGRATION_PHASE_4`.
  Razorpay verification, inventory reservation and order placement are Phase 4.

Phase 2 highlights:

- Public catalogue: `GET /api/v1/categories`, `GET /api/v1/products` (search, category, price range,
  sorting, pagination), `GET /api/v1/products/{slug}`, plus featured/best-sellers/new-arrivals.
- Authenticated profile APIs: `GET/PUT /api/v1/users/me` and `PUT /api/v1/users/me/password`.
- Flyway `V2__seed_catalogue.sql` loads five categories, six products, images, variants and stock.
- Storefront pages: `/products` (filters + pagination), `/product/:slug`, `/profile`, header search.
  The Phase 1 demo catalogue flag was retired.

Still deliberately deferred (documented, not hidden):

- Admin dashboard analytics cards are labelled placeholders; real reports arrive in Phase 5.
- Razorpay / Cloudinary / S3 / SMTP / SMS / FCM are **integration placeholders only**. No keys are
  invented and no fake payment success is produced.

---

## Security notes

- All credentials come from environment variables; none are committed.
- Passwords are hashed with BCrypt. JWTs are signed with `JWT_SECRET` (minimum 32 characters).
- Payment signature verification, webhook idempotency and server-side order confirmation are
  Phase 4 requirements and are **not** faked in Phase 1.
- Admin APIs will be role-protected (`ROLE_ADMIN`); the client-side guard is UX only — the server
  remains the authority.

See [docs/architecture.md](docs/architecture.md) and [docs/environment-variables.md](docs/environment-variables.md).
