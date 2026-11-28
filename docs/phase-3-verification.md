# Phase 3 verification report

## Builds and tests

| Command | Result |
|---|---|
| `mvn clean verify` | ✅ BUILD SUCCESS, 5 tests (3 migrations applied) |
| `npm.cmd run build` (customer-web) | ✅ 426.18 kB initial, 103.17 kB transfer |
| `npm.cmd test -- --watch=false` (customer-web) | ✅ 3 files, 7 tests pass |
| Admin app | unchanged from Phase 2 (build + 1 test pass) |

## Live API checks (local profile)

| Check | Result |
|---|---|
| Register + create address | address id 1, default true, city Chennai |
| Wishlist add | 1 item returned |
| Cart add (2 × ₹349 + 1 × ₹199) | subtotal ₹897, 3 items, free delivery (≥ ₹499), total ₹1058.46 |
| Cart quantity update to 1 | subtotal ₹548 |
| Coupon `welcome10` validation | ₹54.80 discount (10% of ₹548), total ₹630.98 incl. ₹49 delivery + ₹88.78 GST |
| Apply coupon to cart | code normalised to `WELCOME10`, same totals |
| Invalid coupon | HTTP 400 |
| Checkout summary | correct address and ₹630.98 total, `paymentStage = PAYMENT_INTEGRATION_PHASE_4` |
| Clear cart then checkout | HTTP 400 `Your cart is empty` |

## Scope boundary

Checkout is a **preview only**. It never creates an order, never reserves stock and never takes
payment. Order placement, Razorpay signature verification, webhook idempotency and inventory
reservation are Phase 4. The UI button is disabled and labelled accordingly.

## New files

Backend: address/cart/wishlist/coupon entities, repositories, DTOs, services and controllers;
`CheckoutService` + `CheckoutSummaryResponse`; `PricingService`; `V3__seed_customer_coupons.sql`;
checkout pricing environment variables.

Frontend: `shopping.model.ts`, `ShoppingService`, `ShoppingStateService`, `ShoppingService` spec,
and `/addresses`, `/cart`, `/wishlist`, `/checkout` pages. Product cards and detail pages now add
to cart and toggle wishlist; header shows live badge counts.
