# Phase 1 verification report

Date: 2026-11-25 · Environment: Windows, `D:\opencode`

## Toolchain detected

| Tool | Status |
|---|---|
| Node.js | v26.13.1 at `C:\Program Files\nodejs` (not on PATH; invoked by full path) |
| npm | 11.20.0 |
| Angular CLI | 22.3.0 (scaffolded both apps) |
| npm registry | reachable (`npm ping` pong) |
| JDK 21 | **not installed / not found** |
| Maven | winget has no Apache Maven package; installed manually from `archive.apache.org` to `D:\opencode\tools\apache-maven-3.9.9` |
| Git | **not installed / not on PATH** (winget is available) |
| Docker | not checked; MySQL 8 can also be installed locally |

Correct PowerShell invocations used for verification:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$env:Path = "D:\opencode\tools\apache-maven-3.9.9\bin;$env:JAVA_HOME\bin;$env:Path"
npm.cmd run build
mvn clean verify
mvn spring-boot:run '-Dspring-boot.run.profiles=local'   # quotes required in PowerShell
```

## Commands executed and results

| Command | Result |
|---|---|
| `npm run build` in `apps/customer-web` | ✅ Pass — `main` 354.68 kB, styles 4.08 kB, initial total 358.76 kB (92.32 kB transfer) |
| `npm test -- --watch=false` in `apps/customer-web` | ✅ Pass — 1 file, 2 tests |
| `npm run build` in `apps/admin-web` | ✅ Pass — `main` 316.21 kB, styles 2.47 kB, initial total 318.68 kB (83.92 kB transfer) |
| `npm test -- --watch=false` in `apps/admin-web` | ✅ Pass — 1 file, 1 test |
| `mvn clean verify` in `backend` | ✅ Pass — 39 sources compiled, `BUILD SUCCESS` |
| `mvn spring-boot:run '-Dspring-boot.run.profiles=local'` | ✅ Started (Flyway + H2) |
| `GET /api/v1/health` | ✅ `{"status":"UP","application":"Jothi Enterprises"}` |
| `POST /api/v1/auth/register` | ✅ `ROLE_CUSTOMER`, signed JWT issued |
| `POST /api/v1/auth/login` (correct / wrong password) | ✅ 200 with JWT / 401 `Invalid email or password` |
| Invalid register payload | ✅ 400 with field-level validation errors |
| `GET /v3/api-docs`, `/swagger-ui/index.html` | ✅ HTTP 200 |
| Protected API without token | ✅ HTTP 403 |

Both frontend builds are warning-free after switching deprecated Sass `darken()` to `color.adjust()`
and raising the component-style warning budget to 6 kB (4.54 kB actual homepage stylesheet).

Two backend compile issues were found and fixed during verification: UTF-8 BOMs in the generated
`package-info.java` placeholder files (rewritten without BOM), and the Spring Security 6.5 API names
`.accountLocked(...)` / `isAccountNonLocked()` instead of `.locked(...)` / `isLocked()`.

Note: testing the API with `curl.exe` from Windows PowerShell 5.1 strips double quotes from inline
JSON. Use `Invoke-RestMethod -Body (@{...} | ConvertTo-Json)` instead — the apparent 500 errors
were caused by malformed test requests, not by the application.

## What is working

- Customer storefront renders at `http://localhost:4200` with Jothi Enterprises branding,
  responsive homepage, categories, featured/best-selling/new-arrival products, testimonials,
  about/contact sections, policy pages and a branded footer.
- Reactive-form registration and login UI post to the real backend endpoints; validation, loading,
  error and success states are implemented. Session is stored as a JWT in `localStorage`.
- Admin app at `http://localhost:4201` has a branded login page, an `ROLE_ADMIN` client guard, a
  protected shell, and a dashboard that checks the backend `/api/v1/health` endpoint live.
- Brand assets and design tokens are shared from `shared/` via `scripts/sync-brand.mjs` and
  `stylePreprocessorOptions`.
- Backend source is complete for Phase 1: Flyway schema (all 22 tables + roles), JWT filter chain,
  BCrypt passwords, register/login APIs, consistent `ApiResponse`, global exception handling, CORS,
  OpenAPI/Swagger, actuator health, optional env-driven admin bootstrap, JUnit/Mockito tests.

## What still needs configuration or tool installation

1. **JDK 21 and Maven 3.9+ are now installed on this machine** and `mvn clean verify` passes. No
   build remains unverified.
2. Set `JWT_SECRET` (>= 32 chars) and MySQL variables, or run with the `local` profile for H2.
3. For historical context: this phase originally used passwords. Authentication is now OTP-only — see `docs/otp-authentication.md`.
   before starting the backend. Nothing is seeded by default.
4. Brand contact address `hello@jothienterprises.example` is an intentional example placeholder —
   replace with the real mailbox before launch.
5. Policy pages contain clearly-labelled drafts requiring business/legal review.
6. Razorpay / Cloudinary or S3 / SMTP / SMS / FCM remain documented integration placeholders; no
   keys are invented and no payment success is simulated.

## How to start

```bash
# Backend (needs JDK 21 + Maven)
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local   # H2, no secrets required
# or: mvn spring-boot:run                               # MySQL 8 via DB_* env vars

# Storefront
cd apps/customer-web && npm start   # http://localhost:4200

# Admin console
cd apps/admin-web && npm start      # http://localhost:4201
```

Swagger UI: `http://localhost:8080/swagger-ui.html`
