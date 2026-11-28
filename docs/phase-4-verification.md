# Phase 4 verification report

## Builds and tests

| Command | Result |
|---|---|
| `mvn clean verify` | ✅ BUILD SUCCESS — 10 tests pass, 4 migrations applied |
| `npm.cmd run build` (customer-web) | ✅ 467.41 kB initial, 112.70 kB transfer |
| `npm.cmd test -- --watch=false` (customer-web) | ✅ 4 files, 10 tests pass |
| Admin app | unchanged from Phase 3 |

## Live API checks (local profile, Razorpay disabled)

| Check | Result |
|---|---|
| Place order from cart | `PENDING_PAYMENT`, `PENDING`, address snapshot, product/SKU/price snapshots, `payment.enabled = false` |
| Order history / detail | order returned with items and snapshot |
| PDF invoice | HTTP 200, `application/pdf`, 1091 bytes with `Content-Disposition: attachment` |
| Fake client verification | rejected (404/400) — no order marked paid |
| Unsigned webhook | HTTP 401 |
| Cancel unpaid order | `CANCELLED`, reserved stock released |
| Refund on unpaid order | HTTP 400 |

## Unit tests

`RazorpayServiceTest` uses a **test fixture secret only** and verifies:

- HMAC-SHA256 output against a known fixed value
- valid signature accepted
- invalid signature rejected (401)
- verification impossible when Razorpay is disabled
- webhook signature accepted/rejected

## Security properties verified by design

- No card data is collected or stored by Jothi Enterprises.
- The browser never sends a "success" assertion that is trusted — the backend verifies the HMAC.
- Razorpay webhooks are signature-verified before any state change.
- `razorpay_webhook_events.event_id` is unique; repeated deliveries are ignored (idempotency).
- Payment capture and failure handlers are idempotent (status checks before stock movements).
- Stock is reserved at order creation, deducted on verified capture and released on failure/cancel.

## Remaining configuration

To use live/test Razorpay, set `RAZORPAY_ENABLED=true`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
and `RAZORPAY_WEBHOOK_SECRET` from a secret store, and register the webhook URL
`https://<host>/api/v1/payments/webhook` in the Razorpay dashboard. No keys are present in the repo.

Refund **processing** (calling Razorpay refunds and restocking) is an admin capability for Phase 5;
Phase 4 only records refund requests.
