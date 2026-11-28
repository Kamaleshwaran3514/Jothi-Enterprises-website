# Free authentication — TOTP + email magic links

A second, **zero messaging-cost** login option is available alongside SMS OTP.

## Option A — TOTP authenticator codes

- Standard **RFC 6238** TOTP: SHA-1, 6 digits, 30-second period, ±1 step clock drift
- Compatible with **Google Authenticator, Authy, 1Password, Microsoft Authenticator**
- No SMS provider and no per-message cost
- Secret generated with `SecureRandom`, encrypted at rest with AES-GCM (key derived from `JWT_SECRET`)
- Account stays **disabled until a valid code confirms enrollment**
- Login requires a fresh code from the authenticator app; rate limited

### Endpoints

| Method | Path | Body |
|---|---|---|
| POST | `/api/v1/auth/totp/enroll/start` | `{ fullName, email, mobile? }` |
| POST | `/api/v1/auth/totp/enroll/verify` | `{ email, code }` |
| POST | `/api/v1/auth/totp/login/verify` | `{ email, code }` |

`enroll/start` returns `secret` and `otpauthUri` (paste the URI into an authenticator app). It
never activates the account. `enroll/verify` activates it and issues JWT + refresh token.

### UI

Customer website and mobile app → **Sign in free with authenticator / email link**:

1. Create account → add the displayed secret to your authenticator app
2. Enter the 6-digit code → account created
3. Sign out → Authenticator tab → email + current code → signed in

## Option B — Email magic links

- Single-use, 5-minute expiry, SHA-256 hashed at rest, revoked on use
- Delivered by SMTP; use any free/low-cost provider (for example, a free Brevo or Gmail app-password setup)
- Link points at `PUBLIC_APP_URL/auth/magic-link?token=...`; the app exchanges the token for a session

| Method | Path | Body |
|---|---|---|
| POST | `/api/v1/auth/magic-link/send` | `{ email }` |
| POST | `/api/v1/auth/magic-link/verify` | `{ token }` |

Set `PUBLIC_APP_URL` to the website origin (default `http://localhost:4200`).

## Admin authenticator (no SMS)

Administrators can enroll a TOTP authenticator and sign in with it instead of SMS OTP.

- Enrollment requires an active admin session: sign in once with SMS OTP, then open
  **Authenticator setup** in the admin sidebar.
- After confirmation, sign out and choose **Sign in with an authenticator app** on the admin login page.

| Method | Path | Auth |
|---|---|---|
| POST | `/api/v1/auth/admin/totp/enroll/start` | Bearer admin token |
| POST | `/api/v1/auth/admin/totp/enroll/verify` | Bearer admin token, `{ email, code }` |
| POST | `/api/v1/auth/admin/totp/login/verify` | Public, `{ email, code }` |

Enrollment start replaces any previous admin authenticator. Login issues the same admin JWT + refresh
token and is subject to the same server-side RBAC (`ROLE_ADMIN` / `ROLE_SUPER_ADMIN`).

## Configuration

No MSG91 credentials are needed for these modes. For magic links only:

```powershell
$env:OTP_EMAIL_ENABLED = 'true'
$env:SMTP_HOST = '<smtp host>'
$env:SMTP_PORT = '587'
$env:SMTP_USERNAME = '<user>'
$env:SMTP_PASSWORD = '<password>'
$env:PUBLIC_APP_URL = 'http://localhost:4200'
```

TOTP enrollment/login works with **no external service at all**.

## Database

`V7__totp_and_magic_links.sql` adds `totp_enrollments` and `magic_links`. No existing data is changed.

## Tests

- `TotpServiceTest` — RFC 6238 vectors, clock drift, Base32 codec
- `AuthFlowIntegrationTest` — customer enrollment returns secret, account inactive before confirmation,
  confirmation activates, subsequent authenticator login succeeds; admin enrollment requires a session,
  confirmation succeeds and admin authenticator login grants dashboard access

Backend build: **24/24 tests pass**.

## Notes

- SMS OTP, email OTP, TOTP and magic links all issue the same JWT + refresh token and use the same
  users/roles tables; admin provisioning remains a secure backend operation.
- If a user loses their authenticator, an administrator must reset enrollment (Phase 7 follow-up).
