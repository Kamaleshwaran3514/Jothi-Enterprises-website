# Production deployment — Jothi Enterprises

## Status: PREPARED, NOT DEPLOYED

No production deployment, DNS change, Razorpay Live switch, or production database migration has
been performed. Those require your explicit approval and credentials.

## Architecture

```
Browser / mobile app
  -> Firebase Hosting (customer site + admin site, separate Hosting sites)
  -> /api/** rewrite to Spring Boot on Google Cloud Run
  -> MySQL 8 (Cloud SQL recommended, private connection + backups)
```

Firebase Hosting serves only the Angular builds. It does not run the Spring Boot backend.

## Artifacts prepared

- `firebase.json` — two Hosting targets with SPA rewrites and `/api/**` rewrite to Cloud Run service
  `jothi-api` in `us-central1`. **Both values must match your real service before deploying.**
- `.firebaserc` — project `jothi-enterprises-7f60d`; second site `jothi-admin-7f60d` must be created
  in Firebase console (replace the placeholder if you choose a different site ID).
- `apps/customer-web/src/environments/environment.prod.ts` and admin equivalent — production API
  URL is `/api/v1` (same-origin through the Hosting rewrite).
- `scripts/deploy/build-production.ps1`, `deploy-hosting.ps1`, `deploy-backend.ps1`,
  `verify-production.ps1`, `cloud-run-env.example.yaml`.

## Commands (run only after approval)

```powershell
# 1. Build everything
powershell -ExecutionPolicy Bypass -File scripts\deploy\build-production.ps1

# 2. Deploy backend (requires gcloud auth, pushed image, cloud-run-env.yaml)
powershell -ExecutionPolicy Bypass -File scripts\deploy\deploy-backend.ps1

# 3. Deploy frontends (requires firebase CLI + firebase login)
powershell -ExecutionPolicy Bypass -File scripts\deploy\deploy-hosting.ps1

# 4. Verify
powershell -ExecutionPolicy Bypass -File scripts\deploy\verify-production.ps1 -BackendUrl https://<cloud-run-url>
```

Rollback: `firebase hosting:rollback --site <site-id>` and
`gcloud run services update-traffic jothi-api --to-revisions <previous-revision>=100`.

## Missing external configuration — required from you

1. **Firebase Hosting**: create the second Hosting site for admin; confirm chosen site IDs.
2. **Firebase Console**: authorised domains for production, Google OAuth JavaScript origins,
   Phone OTP region policy (India), billing enabled.
3. **Firebase Admin SDK**: service-account JSON stored in your secret manager / Cloud Run env var.
4. **MySQL**: production instance, database `jothi_enterprises`, user, password, TLS.
5. **Razorpay**: test keys first; webhook URL `https://<domain>/api/v1/payments/webhook`; live keys
   only after your explicit approval.
6. **SMTP**: real credentials for email OTP / order emails.
7. **Cloudinary or S3**: product image storage if you want to move beyond local brand assets.
8. **Domain/DNS**: custom domains and HTTPS certificates.

## Security notes

- No secrets are committed; `cloud-run-env.yaml` is gitignored (verify before use).
- Razorpay secret and Firebase private key stay server-side.
- Razorpay Live Mode remains disabled (`RAZORPAY_ENABLED=false`) until you approve the switch.
- Firebase Google Sign-In must be tested in a real browser; the embedded desktop browser cannot
  complete Google's cross-origin popup.
