# OTP authentication (Jothi Enterprises)

All customer, admin and mobile logins use a real OTP flow. There are **no passwords, demo accounts,
fake OTPs or frontend-only authentication bypasses**.

## Endpoints (`/api/v1/auth`)

| Method | Path | Purpose |
|---|---|---|
| POST | `/register/send-otp` | Start registration with name, mobile and optional email |
| POST | `/register/verify-otp` | Verify OTP, activate customer, issue JWT + refresh token |
| POST | `/login/send-otp` | Send login OTP to a registered mobile |
| POST | `/login/verify-otp` | Verify login OTP, issue tokens |
| POST | `/login/email/send-otp` | Send OTP to a registered email (and to the account's mobile via SMS) |
| POST | `/login/email/verify-otp` | Verify email login OTP, issue tokens |
| POST | `/admin/send-otp` | Send OTP only to an active ADMIN / SUPER_ADMIN |
| POST | `/admin/verify-otp` | Verify admin OTP, issue tokens |
| POST | `/resend-otp` | Resend after cooldown (`purpose`: REGISTER / LOGIN / ADMIN) |
| POST | `/refresh` | Rotate refresh token |
| POST | `/logout` | Revoke refresh token |
| GET | `/me` | Authenticated principal |

Never expose an OTP in a response or log one. Responses contain only a masked mobile, expiry,
resend cooldown, provider name and a `devMode` flag.

## Security properties

- `SecureRandom` 6-digit OTP, stored **BCrypt-hashed** in `otp_verifications`
- 5-minute expiry, max 5 verification attempts, 60-second resend cooldown
- New OTP invalidates previous unconsumed OTPs; verified OTP is consumed (no replay)
- Per-identifier rate limiting and an `auth_audit_logs` table for failed attempts
- Refresh tokens stored SHA-256 hashed, rotated on use and revoked on logout
- `ROLE_ADMIN` / `ROLE_SUPER_ADMIN` enforced on every `/api/v1/admin/**` endpoint
- Route guards call `GET /api/v1/users/me`; localStorage is never proof of identity

## Development mode (no SMS)

SMS is always the primary channel. The **same OTP** is also emailed when `OTP_EMAIL_ENABLED=true`
and SMTP is configured (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`). The response
field `emailSent` reports whether email delivery was active; an email failure fails the request
rather than claiming the OTP was sent.

`SMS_PROVIDER=dev` (default) writes OTPs to `backend/target/dev-sms-otps.log`:

```
2026-... ***3210 OTP=123456
```

**No SMS is sent.** The UI shows a "Development mode" notice. This provider is blocked when the
`prod` or `production` Spring profile is active.

## Real SMS delivery (MSG91)

1. Create an MSG91 account and complete Indian DLT registration.
2. Register an approved sender ID and OTP template.
3. Set:
   ```powershell
   $env:SMS_PROVIDER = 'msg91'
   $env:MSG91_AUTH_KEY = '<authkey>'
   $env:MSG91_TEMPLATE_ID = '<dlt template id>'
   $env:MSG91_SENDER_ID = '<approved sender>'
   ```
4. The template must contain the `##OTP##` variable (or the field used by your MSG91 template).
5. Restart the backend with `mvn spring-boot:run '-Dspring-boot.run.profiles=local'` for testing,
   or the production profile with real credentials.
6. If the provider fails, the OTP is **not** persisted and the API returns an error — it never
   claims an SMS was sent.

The provider is behind `SmsProvider`/`SmsGateway`, so another vendor can be added without touching
the authentication service.

## Database migration

`V5__otp_and_sessions.sql` adds `otp_verifications`, `refresh_tokens`, `auth_audit_logs`, a unique
index on `users.phone`, and the `ROLE_SUPER_ADMIN` role. Existing users, roles, orders and other
data are untouched.

## Admin provisioning

There is no public admin registration. Set `JOTHI_ADMIN_PHONE` (10-digit Indian number), optionally
`JOTHI_ADMIN_EMAIL` and `JOTHI_SUPER_ADMIN=true`, then start the backend. The admin signs in by OTP
at http://localhost:4201 using that number.

## Manual test flow

1. Start backend with `SMS_PROVIDER=dev`.
2. Customer web: `/register` → name + mobile → Send OTP → read OTP from the dev log → Verify → home.
3. Sign out, `/login` → mobile → Send OTP (a fresh OTP each time) → Verify → home.
4. Admin: provision with `JOTHI_ADMIN_PHONE`, open http://localhost:4201 → mobile → OTP → dashboard.
5. Customer login must be rejected by `/auth/admin/send-otp`, and a customer JWT must get HTTP 403
   from `/api/v1/admin/**`.

## Remaining production requirements

- Real MSG91 credentials + DLT-approved template/sender and successful live delivery test
- Persistent MySQL 8 (not in-memory H2)
- Replace in-memory `RateLimiter` with Redis for multi-instance deployments
- Set a strong fixed `JWT_SECRET` and restrict CORS to real HTTPS origins
- Consider HttpOnly SameSite cookies for browser tokens (current architecture uses bearer tokens)
- Complete security testing / monitoring before declaring production readiness
