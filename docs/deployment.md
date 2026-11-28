# Deployment — Jothi Enterprises

## Current status

Phase 7 configuration is complete: Docker images, a full compose stack, a `prod` Spring profile,
fail-fast production validation, structured logging and deployment documentation.

**Not verified here:** Docker is not installed in this environment, so container builds and the
compose stack could not be executed. Dockerfiles are written for stable public base images and must
be built/tested on a Docker host before production use.

## Containers

| Image | Source | Exposes |
|---|---|---|
| `jothi-backend` | `backend/Dockerfile` (Maven build → Temurin 21 JRE, non-root user) | 8080 |
| `jothi-customer-web` | `apps/customer-web/Dockerfile` (Node 22 build → nginx SPA) | 80 |
| `jothi-admin-web` | `apps/admin-web/Dockerfile` | 80 |
| `mysql:8.4` | `infrastructure/docker-compose.yml` | 3306 |

nginx configs use `try_files ... /index.html` so Angular deep links work.

## Production profile

`application-prod.yml` requires these from the environment (no safe defaults):

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `JWT_SECRET` (≥32 chars)
- `CORS_ALLOWED_ORIGINS` (real HTTPS origins)
- `SMS_PROVIDER` (must not be `dev`)
- `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `MSG91_SENDER_ID`
- Optional: `OTP_EMAIL_ENABLED=true` + `SMTP_*`

`ProductionConfigValidator` fails startup if the JWT secret is short, the DB is H2, CORS contains
localhost, or the dev SMS provider is selected. Swagger UI and API docs are disabled in production.

## Start the stack

```bash
cp .env.example .env          # then edit with real values
cd infrastructure
docker compose up -d --build
docker compose logs -f backend
```

Stop:

```bash
docker compose down
```

Data persists in the `jothi-mysql-data` volume.

## Reverse proxy / TLS

Terminate TLS at nginx, Traefik or your cloud load balancer. Set
`CORS_ALLOWED_ORIGINS=https://shop.example.com,https://admin.example.com` and
`server.forward-headers-strategy=framework` is already enabled in prod.

## Monitoring

- `GET /actuator/health` for liveness/readiness
- Logs: console plus rolling file `logs/jothi-enterprises.log`, 14-day retention, 256 MB cap
- Never log OTPs, tokens, passwords or full payment payloads

## Multi-instance caveat

`RateLimiter` is in-memory per JVM. For more than one backend instance, back it with Redis so OTP
rate limits and cooldowns are shared. The interface is small and isolated.

## Credential setup helpers

Each script stores values in the **current Windows user environment**; nothing is written into the
repository. Run them from a normal PowerShell, then restart the backend from a **new** PowerShell
window so the process inherits the values.

| Script | What it configures |
|---|---|
| `scripts/setup-payments.ps1` | Razorpay key ID, key secret, webhook secret, enable/disable flag |
| `scripts/setup-free-email.ps1` | SMTP host/port/user/password, sender, `OTP_EMAIL_ENABLED`, `PUBLIC_APP_URL` |
| `scripts/setup-sms.ps1` | `SMS_PROVIDER=msg91`, MSG91 auth key, DLT template ID, sender ID |
| `scripts/setup-firebase.ps1` | Firebase web config, Google client ID, service-account file path |

Webhook URL to register in the Razorpay dashboard:
```
https://<your-domain>/api/v1/payments/webhook
```

## What still needs to be supplied by the operator

These cannot be generated or invented by the code:

1. **Razorpay** test/live key ID, key secret and webhook secret.
2. **SMTP** credentials (Gmail app password, Brevo, Zoho, etc.) and a sender address.
3. **MSG91** auth key, a DLT-approved OTP template containing `##OTP##`, and an approved sender ID —
   only if you want Firebase Phone OTP in addition to Google sign-in.
4. **MySQL 8** host/credentials and a persistent volume for production.
5. **HTTPS domain** for the storefront and admin, added to Firebase authorised domains and Google
   OAuth authorised JavaScript origins.
6. **Real product prices, descriptions and stock levels** for the 33 catalogue items (currently
   sensible placeholders).
7. **WSL2** enabled on this Windows machine before Docker can run.

Without these, the app runs in local mode: no real payments, no real SMS, Firebase Google sign-in
works in a normal browser, and invoices/catalogue/orders are otherwise fully functional.

## Pre-launch checklist

- [ ] Real MSG91 account, DLT-approved template and sender ID; test OTP received on a phone
- [ ] Real SMTP credentials; test OTP received by email when enabled
- [ ] MySQL 8 persistent volume with backups
- [ ] Strong fixed `JWT_SECRET` stored in a secret manager
- [ ] CORS restricted to production HTTPS origins
- [ ] HTTPS termination + secure cookie decision for browser tokens
- [ ] Redis rate limiting if horizontally scaled
- [ ] Container builds verified on a Docker host
- [ ] Playwright smoke tests run against the production-like stack

## Production requirements still open

Real SMS/email delivery proof, Docker verification, Redis for multi-instance deployments, and a
final security review. Do not describe the deployment as production-ready until these are complete.
