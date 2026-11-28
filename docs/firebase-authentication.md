# Firebase Authentication — Google Sign-In + Phone OTP

Firebase Auth is available as an additional sign-in option on the customer website, admin website
and mobile app. **Firebase is only an identity provider.** The browser never gets a Jothi session
from Firebase alone: the ID token is sent to our backend, verified with the Firebase Admin SDK, and
exchanged for the same JWT + refresh token used by every other login method.

## What "save login" means here

- Firebase uses `browserLocalPersistence`, so the Google/phone identity survives browser restarts.
- On page load, the route guard silently obtains a fresh Firebase ID token and exchanges it for a
  new Jothi JWT — no password, no extra tap.
- The existing OTP, TOTP and magic-link methods remain available as backups.

## Step 1 — Create the Firebase project

1. Go to <https://console.firebase.google.com/> → **Add project** → name it (e.g. `jothi-enterprises`).
2. Disable Google Analytics unless you want it.
3. In **Build → Authentication → Sign-in method**, enable:
   - **Google** (support email = your Google account)
   - **Phone** (India `+91` is supported; billing may be required even on the free quota)
4. In **Authentication → Settings → Authorized domains**, add every origin that will sign in:
   - `localhost` (for local development)
   - your production storefront and admin domains
5. For Phone sign-in, the reCAPTCHA domain must be authorised (Firebase provisions this automatically
   for `localhost` and your authorised domains).

## Step 2 — Get the public web config

In Firebase console → **Project settings → Your apps → Web app → SDK setup and configuration**, copy
the `apiKey`, `authDomain`, `projectId`, `appId`, `storageBucket`, `messagingSenderId`. These are
public browser values; they are safe to store in environment variables.

## Step 3 — Get the private service-account key (backend only)

1. Firebase console → **Project settings → Service accounts**.
2. Click **Generate new private key** and download the JSON file.
3. Store it **outside the repository** (e.g. `C:\Users\kamal\secrets\jothi-firebase.json`).
4. Never commit it, never paste it in chat. Set `FIREBASE_SERVICE_ACCOUNT_FILE` to its local path,
   or set `FIREBASE_SERVICE_ACCOUNT_JSON` to the JSON text in your environment.

## Step 4 — Set environment variables

Run the interactive helper (prompts hidden for the JSON path — no secrets are printed or written to the repo):

```powershell
.\scripts\setup-firebase.ps1
```

Or set them manually:

```powershell
setx FIREBASE_ENABLED "true"
setx FIREBASE_API_KEY "<web apiKey>"
setx FIREBASE_AUTH_DOMAIN "<project>.firebaseapp.com"
setx FIREBASE_PROJECT_ID "<project id>"
setx FIREBASE_APP_ID "<appId>"
setx FIREBASE_STORAGE_BUCKET "<project>.firebasestorage.app"
setx FIREBASE_MESSAGING_SENDER_ID "<sender id>"
setx FIREBASE_GOOGLE_CLIENT_ID "<web OAuth client id>"
setx FIREBASE_SERVICE_ACCOUNT_FILE "C:\Users\kamal\secrets\jothi-firebase.json"
```

Open a **new** terminal so the variables are visible, restart the backend, then confirm:

```powershell
Invoke-RestMethod http://localhost:8080/api/v1/config/firebase | ConvertTo-Json
```

`data.enabled` must be `true`.

## Step 5 — Use it

| Client | URL | Option |
|---|---|---|
| Customer website | `http://localhost:4200/firebase-login` | Continue with Google / phone code |
| Admin website | `http://localhost:4201/firebase-login` | Same |
| Mobile app | login page → **Sign in with Google / Firebase phone code** | Same |

## Why Google sign-in uses Google Identity Services

Firebase's `signInWithPopup` / `signInWithRedirect` helpers store their initial state in
`sessionStorage` on the `authDomain`. Embedded browsers (including desktop app webviews) and Chrome
with storage partitioning block that cross-site storage, producing:

> Unable to process request due to missing initial state.

The clients therefore use Google Identity Services directly: Google returns an access token, it is
passed to `signInWithCredential(auth, GoogleAuthProvider.credential(null, accessToken))`, and the
resulting Firebase ID token is verified by our backend as usual. This avoids the partitioned
storage entirely. It requires the **web OAuth client ID** (`FIREBASE_GOOGLE_CLIENT_ID`) and that
client must list `http://localhost:4200` / `http://localhost:4201` as authorised JavaScript origins.

Find it in: Firebase console → **Authentication → Sign-in method → Google → Web SDK configuration → Web client ID**, or Google Cloud console → **APIs & Services → Credentials → OAuth 2.0 Client IDs (Web client)**. It looks like `123456789012-abcdefghijklmnop.apps.googleusercontent.com`.

## Phone OTP — required Firebase Console settings

The frontend flow (`sendPhoneCode` → reCAPTCHA → `signInWithPhoneNumber` → `verifyPhoneCode` →
`/auth/firebase/verify`) is implemented in all three apps. Real SMS delivery is controlled entirely
by your Firebase project:

1. **Authentication → Sign-in method → Phone** must be Enabled.
2. **Authentication → Settings → SMS region policy** must allow India (`IN`) or all regions. A previous
   live request was rejected by Firebase with
   `OPERATION_NOT_ALLOWED : SMS unable to be sent until this region enabled by the app developer` —
   that error comes from Firebase, not from this application.
3. The project needs **billing (Blaze)** enabled: SMS is metered even within the free monthly quota.
4. **Authentication → Settings → Authorized domains** must include `localhost` and every production
   origin (`4200`, `4201`, `4202` are origins, so add the host `localhost` once).
5. The Google Cloud OAuth web client must list `http://localhost:4200`, `http://localhost:4201`,
   `http://localhost:4202` as **Authorized JavaScript origins**.
6. reCAPTCHA widgets are cleared before each new send and after verification to avoid
   `auth/argument-error`; if you still see it, reload the page and try again.

Android (Capacitor) additionally needs the app's **SHA-1 and SHA-256** fingerprints registered in
Firebase project settings and a `google-services.json` added before enabling native phone auth. The
current app has push disabled and does not ship that file.

## Profile persistence

Profiles are stored on the backend in `users` (name, phone) and `addresses` (address, city, state,
PIN). Firebase UID is the canonical identity and is carried in the JWT claim `firebaseUid`;
`GET/PUT /users/me` and `POST /users/me/profile` resolve by Firebase UID first, then by email.
`FirebaseAuthService.exchange()` hydrates the Angular session from `GET /users/me` after every
sign-in, so saved details (not Google profile fields) are authoritative. Blank fields never
overwrite existing values; duplicate phone numbers return a clear 400/409.

## Google and phone sign-in together

Both providers call the same backend endpoint and resolve to the same customer row when the Firebase
UID matches. Legacy rows are linked only when Firebase has **verified** the email (`email_verified`)
or the phone number (Firebase Phone auth). Two different Firebase UIDs are never merged merely
because an email or phone string matches.

## Sign-in UI

`/login` shows the original sign-in options (Mobile/Email OTP, plus links to the Firebase page),
and `/firebase-login` shows **both** Continue with Google and Firebase Phone OTP (with reCAPTCHA).
The same applies to the admin and mobile apps.

Google OAuth must be completed in a normal Chrome/Edge window. Embedded desktop-app browsers cannot
complete Google's popup flow (they block its cross-site `gsi/transform` helper); Firebase Phone OTP
works in the embedded browser provided the Firebase Console region/billing settings above are applied.

## Admin mapping (important)

There is **no public admin registration**. A Firebase identity maps to an administrator only when
its verified email or phone matches an already provisioned admin account. Otherwise it creates a
`ROLE_CUSTOMER` account. To sign into the admin console with Firebase:

1. Provision the admin first with `JOTHI_ADMIN_PHONE` (and ideally `JOTHI_ADMIN_EMAIL`) at backend startup.
2. Sign in with Google using that **same email**, or with that **same phone number** in Firebase Phone.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/config/firebase` | Public web config for the clients |
| POST | `/api/v1/auth/firebase/verify` | Verified ID token → Jothi JWT + refresh token |

## Security notes

- The Admin SDK verifies signature, expiry, issuer and audience on every sign-in.
- Email/password sign-in was deliberately not enabled — Google and phone are passwordless.
- Non-Indian phone numbers are rejected (the platform is India-focused).
- Phone OTP is charged by Firebase; Google Sign-In has no per-message cost.

## Verification status

Backend **27/27 tests pass**; customer, admin and mobile builds pass. Live Firebase sign-in cannot
be verified until a Firebase project exists and credentials are configured.
