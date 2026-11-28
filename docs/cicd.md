# CI/CD — Cloudflare production deployment

## Live production

| Component | URL / resource |
|---|---|
| Customer storefront | https://jothi-customer.pages.dev |
| Admin console | https://jothi-admin.pages.dev |
| Backend API | https://jothi-api.karthikajothi711.workers.dev/api/v1 |
| Health check | https://jothi-api.karthikajothi711.workers.dev/api/v1/health |
| Database | Cloudflare D1 `jothi-db` (`a3af8b70-321a-4980-be1f-06d5c404378e`) |

All data lives in D1, not in the browser. Refreshing, logging out and logging back in re-fetches
from the Worker. Deployments never reset the database.

## Workflows

- `.github/workflows/backend.yml` — triggers on changes under `cloudflare-migration/`.
  Compiles `src/worker.ts`, runs the smoke test, writes the Worker secrets, deploys, then checks
  `/health`. If the deploy succeeded but the health check fails, it rolls back to the previous
  Worker version.
- `.github/workflows/frontend.yml` — triggers on changes under `apps/customer-web/`,
  `apps/admin-web/`, `shared/` or `scripts/sync-brand.mjs`. Runs unit tests, builds the
  `cloudflare` configuration, deploys both Pages projects to the stable production alias, then
  verifies both URLs return HTTP 200.

Both workflows use a concurrency group so overlapping production deploys queue instead of racing.

## One-time GitHub setup

1. Create an empty GitHub repository and push this project's `main` branch.
2. Add these repository secrets (**never commit them**):
   - `CLOUDFLARE_API_TOKEN` — token with **Workers Scripts:Edit**, **Pages:Edit**, **D1:Edit**.
   - `CLOUDFLARE_ACCOUNT_ID` — `94d8032e47614a7d5a0fbed4adc421ac`.
   - `GOOGLE_CLIENT_ID` — the Google OAuth client ID used by sign-in.
   - `JWT_SECRET` — the same secret already used by the live Worker.
3. Add the production origins to the Google OAuth client's **Authorized JavaScript origins**:
   - `https://jothi-customer.pages.dev`
   - `https://jothi-admin.pages.dev`

## Daily workflow

```
Edit code locally (OpenCode / PowerShell)
  -> test locally
  -> git commit
  -> git push origin main
  -> GitHub Actions: build + test + deploy
  -> production URL serves the update automatically
```

## Environments

- **Development:** local builds use `environment.ts` / localhost APIs.
- **Staging:** `preview` branch on Pages (`preview.jothi-customer.pages.dev`,
  `preview.jothi-admin.pages.dev`); never writes production data.
- **Production:** `main` branch, stable `pages.dev` URLs and the live Worker/D1.

## Safety rules

- Schema changes are versioned SQL in `cloudflare-migration/schema.sql`; take a D1 export backup
  before applying them to production.
- No secret or private key is committed; `.env`, `.dev.vars`, `*.key`, `*.pem` are gitignored.
- A failing test or health check blocks the workflow; a failed production deploy rolls back.
- Firestore is not used — the live database is D1. "Real-time" updates are delivered by the
  Worker API on each page/data load rather than Firestore listeners.
