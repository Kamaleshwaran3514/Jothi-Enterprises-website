# Phase 5 verification report

## Builds and tests

| Command | Result |
|---|---|
| `mvn clean verify` | ✅ BUILD SUCCESS — 10 tests pass |
| `npm.cmd run build` (admin-web) | ✅ 371.93 kB initial |
| `npm.cmd test -- --watch=false` (admin-web) | ✅ 1 test pass |
| Customer app | unchanged from Phase 4 |

## Live API checks (local profile)

| Check | Result |
|---|---|
| Customer JWT on `/admin/dashboard` | HTTP 403 — RBAC enforced on the server |
| Admin JWT on `/admin/dashboard` | real counts (orders, revenue, customers, products, low stock, pending payments, recent orders) |
| Admin product list | 6 products with `variantId` and stock |
| Create product | created id 7 via admin API |
| Adjust stock | stock updated to 15 with an inventory transaction recorded |
| Categories / customers / coupons / reviews | 5 / 2 / 2 / 0 returned |

## Admin console

- Login page issues an admin JWT and stores it under `jothi_admin_token`.
- Sidebar now links to Dashboard, Products, Orders, Customers, Coupons and Reviews.
- Dashboard shows live figures from `/admin/dashboard` instead of placeholders.
- Products page: list, create/edit, delete and ±10 stock adjustment.
- Orders page: status changes, shipment creation (paid orders only), refund approval/rejection.
- Customers, coupons and reviews pages: read/moderation views.

## Refund behaviour

Approving a refund calls the **real Razorpay refund API** via `POST /v1/refunds`. If Razorpay is not
configured, the request fails with a clear error and no refund is marked processed. On success the
refund is recorded as `PROCESSED`, the order as `REFUNDED`, payment as `REFUNDED`, and stock is restocked.

## Still outstanding

- Notification management and business settings pages (lower-priority admin capabilities).
- Phase 6 mobile apps and Phase 7 production hardening (Docker, monitoring, MySQL persistence).
