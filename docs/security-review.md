# Security review — Phase 7

## Verified controls

| Area | Finding |
|---|---|
| Authentication | OTP-only. No password login, demo account, fake OTP or auto-login remains in source. |
| OTP storage | BCrypt-hashed in `otp_verifications`; 5-minute expiry, 5 attempts, 60-second resend cooldown, single-use consumption, previous OTPs invalidated. |
| OTP delivery | SMS primary via `SmsGateway`; email secondary via `EmailOtpService`. Provider failure prevents persistence and does not claim success. OTPs never appear in responses or logs. |
| Authorization | `/api/v1/admin/**` guarded by class-level `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`; customer tokens get 403. Public registration creates only `ROLE_CUSTOMER`. |
| Admin provisioning | Only via `JOTHI_ADMIN_PHONE` environment variable at backend startup — no public admin registration, no hardcoded admin credentials. |
| Secrets | No hardcoded API keys/passwords in source or config; `.env` is gitignored; production secrets are required env vars. |
| Payments | Razorpay order/payment signatures verified server-side; webhook signatures verified with idempotency ledger; no card data stored. |
| Input validation | Bean Validation on auth/DTOs; global exception handler with stable envelopes; no stack traces exposed. |
| CORS | Configurable allow-list; production validator rejects localhost origins. |
| Logging | SLF4J + rolling file; no OTP, token, password or full payment payload logging. |
| JWT | Signed HS512; production requires a ≥32-character `JWT_SECRET`; access tokens expire; refresh tokens are SHA-256 hashed, rotated and revoked on logout. |

## Remaining hardening items

1. **Real SMS/email delivery** — MSG91 + DLT template/sender and SMTP credentials must be supplied and live-tested.
2. **Docker verification** — container builds and compose stack not yet executed in this environment.
3. **Distributed rate limiting** — `RateLimiter` is per-JVM in-memory; use Redis if running multiple backend instances.
4. **Browser token storage** — access/refresh tokens currently in `localStorage`. Prefer HttpOnly + Secure + SameSite cookies for the browser apps when compatible with the CORS/API topology.
5. **Playwright smoke tests** — unit/integration tests exist; browser-level smoke tests are still pending.
6. **Monitoring/alerting** — `/actuator/health` is available; external alerting is not configured.
7. **Backups** — MySQL data volume exists; backup/restore procedure must be defined by the operator.

## Conclusion

No critical bypass was found in the implemented code. Do not declare production-ready until items 1–4 are completed and verified.
