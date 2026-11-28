# Environment variables reference

All configuration is supplied through environment variables. `.env.example` is the canonical
template; copy it to `.env` for local work and keep `.env` out of Git.

Spring Boot maps these automatically in `application.yml` via `${VAR_NAME:default}` placeholders.
For `npm start`, export the same variables in your shell if you need to override frontend defaults
(the frontends currently use `src/environments/environment.ts` values).

| Variable | Required | Used by | Purpose |
|---|---|---|---|
| `DB_URL` | Yes (default profile) | backend | JDBC URL for MySQL 8. Create DB `jothi_enterprises` with `utf8mb4`. |
| `DB_USERNAME` | Yes (default profile) | backend | Database user with DDL/DML rights for Flyway. |
| `DB_PASSWORD` | Yes (default profile) | backend | Database password. |
| `DB_DRIVER` | No | backend | Defaults to `com.mysql.cj.jdbc.Driver`. |
| `HIBERNATE_DIALECT` | No | backend | Defaults to `org.hibernate.dialect.MySQLDialect`. |
| `DDL_AUTO` | No | backend | Defaults to `none` because Flyway owns the schema. Set to `validate` only after confirming dialect/type parity on your MySQL 8 instance. |
| `JWT_SECRET` | **Yes in production** | backend | HMAC key, **minimum 32 characters**. Generate with `openssl rand -base64 48`. When absent in the `local` profile only, a random ephemeral key is generated at startup. |
| `JWT_EXPIRATION_MS` | No | backend | Access-token lifetime; default 86400000 (24h). |
| `CORS_ALLOWED_ORIGINS` | No | backend | Comma-separated origins; defaults to localhost:4200/4201. |
| `FREE_DELIVERY_THRESHOLD` | No | backend | Cart total (after discount) at or above which delivery is free; default `499`. |
| `DELIVERY_CHARGE` | No | backend | Flat delivery fee below the threshold; default `49`. |
| `TAX_RATE` | No | backend | GST multiplier; default `0.18` (18%). |
| `SMS_PROVIDER` | No | backend | `dev` (default) or `msg91`. `dev` sends **no SMS** and writes OTPs to `DEV_OTP_FILE`; blocked in production profile. |
| `SMS_COUNTRY_CODE` | No | backend | Default `91`. Numbers are normalised to E.164. |
| `DEV_OTP_FILE` | No | backend | Local gitignored file for development OTPs only. |
| `MSG91_AUTH_KEY` | Real SMS | backend | MSG91 auth key. Required with `SMS_PROVIDER=msg91`. |
| `MSG91_TEMPLATE_ID` | Real SMS | backend | DLT-approved OTP template ID. |
| `MSG91_SENDER_ID` | Real SMS | backend | Approved sender ID. |
| `AUTH_OTP_EXPIRY_SECONDS` | No | backend | OTP lifetime; default `300` (5 minutes). |
| `AUTH_MAX_OTP_ATTEMPTS` | No | backend | Verification attempts per OTP; default `5`. |
| `AUTH_RESEND_COOLDOWN_SECONDS` | No | backend | Resend cooldown; default `60`. |
| `AUTH_RATE_LIMIT_PER_WINDOW` | No | backend | OTP send/verify requests per window; default `5`. |
| `AUTH_RATE_LIMIT_WINDOW_SECONDS` | No | backend | Rate-limit window; default `300`. |
| `JOTHI_ADMIN_PHONE` | Admin provisioning | backend | Mobile number used to create the first admin. No admin is created if blank. |
| `JOTHI_ADMIN_EMAIL` | No | backend | Optional admin email; a local placeholder is generated if blank. |
| `JOTHI_ADMIN_GOOGLE_EMAIL` | No | backend | Secure operator path: grants admin to an **existing** Firebase/Google account by verified email. The account must sign in once first, then the backend must restart. |
| `RAZORPAY_ENABLED` | No | backend | Default `false`. Set `true` only with valid keys; otherwise orders stay pending and no payment is claimed. |
| `RAZORPAY_KEY_ID` | Phase 4 | backend | Razorpay public key. |
| `RAZORPAY_KEY_SECRET` | Phase 4 | backend | Razorpay secret; **backend only**, never shipped to the browser. |
| `RAZORPAY_WEBHOOK_SECRET` | Phase 4 | backend | Used to verify webhook signatures. |
| `CLOUDINARY_*` / `AWS_*` | Phase 2/5 | backend | Product image storage. Choose one provider. |
| `SMTP_*`, `MAIL_FROM` | Phase 4/5 | backend | Outbound email. |
| `OTP_EMAIL_ENABLED` | Free auth | backend | `true` enables email OTP and magic-link delivery. |
| `OTP_EMAIL_FROM` | Free auth | backend | Sender address for OTP emails and magic links. |
| `SMTP_AUTH` / `SMTP_STARTTLS` | Free auth | backend | Set `true` for real providers; `false` for the local catch-all server. |
| `PUBLIC_APP_URL` | Free auth | backend | Website origin embedded in magic links. Default `http://localhost:4200`. |
| `FIREBASE_ENABLED` | Firebase | backend | `true` enables Firebase ID-token verification. Default `false`. |
| `FIREBASE_*` (web config) | Firebase | backend + clients | `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`. Public values served by `/api/v1/config/firebase`. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` / `FIREBASE_SERVICE_ACCOUNT_FILE` | Firebase | backend | Private service-account key, inline or as a local file path. **Never commit.** |

## PDF invoice

`InvoiceService` prints these on every order invoice. All are optional; defaults are shown.

| Variable | Purpose |
|---|---|
| `INVOICE_SELLER_NAME` | Seller name (default `Jothi Enterprises`). |
| `INVOICE_SELLER_ADDRESS` | Address lines separated by `|`, e.g. `14B, Northern Street\|Chennai\|600001`. |
| `INVOICE_SELLER_PHONE` | Phone printed under the address. |
| `INVOICE_SELLER_EMAIL` | Email printed under the address. |
| `INVOICE_SELLER_GSTIN` | GSTIN printed under the address. |
| `INVOICE_TERMS` | Terms & conditions paragraph. |

The invoice layout follows the sample invoice: branded logo header, invoice metadata, Bill To / Ship To
columns, a deep-blue items table, a subtotal row, and a light-blue totals box with tax rate, total and
balance due. The logo is a generated PNG from `shared/brand/logo.svg`, stored at
`backend/src/main/resources/invoice/logo.png`.

Firebase setup guide: `docs/firebase-authentication.md`. Interactive helper: `scripts/setup-firebase.ps1`.

| `FCM_*` | Phase 6/7 | backend | Firebase Cloud Messaging push notifications. |

### Free email setup

TOTP authentication needs no external service. For email magic links, configure any free SMTP
provider (for example Brevo's free tier or a Gmail app password) by running:

```powershell
.\scripts\setup-free-email.ps1
```

The script prompts for credentials and stores them as **user environment variables**; nothing is
written into the repository. Open a new terminal, restart the backend, then use the
**Email link** tab on `/free-login`. For local testing without a provider, keep
`SMS_PROVIDER=dev` and point SMTP at the local catch-all on port 1025.


## External services that require credentials

| Service | Needed for | Behaviour when not configured |
|---|---|---|
| MySQL 8 | Persistent production data | Use `-Dspring-boot.run.profiles=local` for in-memory H2. |
| Razorpay | Payments (Phase 4) | No payment endpoints enabled; UI must not claim success. |
| Cloudinary or S3 | Product image upload (Phase 5) | Phase 1 ships local SVG artwork from `shared/brand`. |
| SMTP | Order/password emails (Phase 4+) | No email is sent; logs a clear warning when invoked. |
| MSG91 | Real OTP SMS delivery | `SMS_PROVIDER=dev` writes OTPs to a local file and sends nothing; real delivery requires MSG91 keys, an approved sender ID and a DLT-registered OTP template. |
| Firebase (FCM) | Push notifications (Phase 6) | Disabled; documented placeholder. |

> Never place real credentials in `application.yml`, TypeScript source, Dockerfiles or Git history.
