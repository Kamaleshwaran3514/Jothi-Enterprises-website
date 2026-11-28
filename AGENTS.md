# AGENTS.md — Jothi Enterprises

Instructions for AI agents and contributors working in this repository.

## Non-negotiable rules

1. **Brand:** public-facing name is always **Jothi Enterprises**. Never use "HerbalKart" anywhere
   user-visible (UI, email, invoice, notification, browser title, docs for end users).
2. **Single seller:** Jothi Enterprises owns all products. Do not add seller registration, vendor
   onboarding, marketplace commission logic, or multi-vendor APIs.
3. **Secrets:** never hardcode or commit API keys, passwords, JWT secrets, DB credentials or webhook
   secrets. Read them from environment variables. `.env` and `*.env` (except `.env.example`) must
   stay gitignored.
4. **Payments:** never simulate success. An order is paid only after backend verification of the
   Razorpay signature/webhook. Never store card data.
5. **Do not overwrite or delete existing files without permission.** This includes the unrelated
   `D:\opencode\shopverse` project which lives next to this repository.
6. **Incremental delivery:** work one phase at a time and stop for approval at the phase boundary.

## Code conventions

### Backend (Java 21 / Spring Boot 3)
- Base package `com.jothienterprises`; one module package per bounded context.
- Layer flow: `Controller -> Service -> Repository -> Database`. Controllers must not contain business rules.
- All REST endpoints are under `/api/v1`.
- Requests and responses use DTOs/records. Entities never leak through controllers.
- Wrap every API response in `ApiResponse<T>`; errors use the global handler.
- Use Bean Validation on request DTOs; paginate every collection endpoint.
- `@Transactional` on service methods that mutate more than one aggregate.
- Database changes go through **Flyway migrations** in `backend/src/main/resources/db/migration`.
  Never edit an already-applied migration; add a new version.
- Monetary fields are `BigDecimal` mapped to `DECIMAL(12,2)`. Never use `double` for money.
- Log with SLF4J; never log tokens, passwords or full payment payloads.

### Frontend (Angular 22, standalone components)
- Standalone components, signals for local state, `HttpClient` through services only.
- Strict TypeScript. No `any` unless justified with a comment.
- SCSS design tokens come from `shared/design-tokens` (configured via `stylePreprocessorOptions`).
  Do not hardcode brand colours in components.
- Assets (logo, product art) come from `shared/brand`. `scripts/sync-brand.mjs` (run by `prebuild`
  / `prestart`) copies them into each app's `public/brand`; never edit the copies by hand.
- Loading, empty and error states are mandatory for every data-driven view.
- Keep component files small; prefer separate `.ts` / `.html` / `.scss` files for page-level components.

### Mobile (Phase 6)
- Ionic Angular 9 + Capacitor 8 in `apps/mobile`, same `/api/v1` backend, same shared brand assets.
- Android platform is generated under `apps/mobile/android`; iOS must be generated on macOS.
- Set the backend URL in `src/environments/environment.ts` for emulator/device/production.
- Never duplicate business rules client-side.
- Mobile authentication is OTP-only via the shared backend; no passwords or demo accounts.

## Testing expectations
- Backend: JUnit 5 + Mockito for services, `@WebMvcTest`/`@SpringBootTest` for controllers.
- Frontend: Vitest specs for services and critical components; Playwright smoke tests in Phase 7.
- A feature is not "done" until its happy path and at least one failure path are covered.

## Definition of done for a phase
- Builds pass (`mvn -q clean verify`, `npm run build`, `npm test`).
- New environment variables documented in `docs/environment-variables.md` and `.env.example`.
- README phase table updated.
- No secret, fake success response or unverified integration is left in the codebase.
