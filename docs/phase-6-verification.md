# Phase 6 verification report

## Toolchain

- Angular 22.3.0 app scaffolded in `apps/mobile`
- Ionic Angular 9.0.13 (peer-compatible with Angular 22)
- Capacitor 8.6.2 core/CLI/Android/iOS, `@capacitor/push-notifications` 8.1.3
- `zone.js` added with `provideZoneChangeDetection()` for Ionic change detection

## Builds and tests

| Command | Result |
|---|---|
| `npm run build` (mobile) | ✅ 931.53 kB initial, 199.71 kB transfer; output `dist/mobile/browser` |
| `npm test -- --watch=false` (mobile) | ✅ 1 file, 2 tests pass |
| `npm run cap:add:android` | ✅ native Android project created |
| `npm run cap:sync` | ✅ web assets copied into `android/app/src/main/assets/public` |

Backend and web apps unchanged from Phase 5 (all builds/tests still pass).

## Features in the mobile app

- Login/registration with JWT stored under `jothi_mobile_token` and a dedicated HTTP interceptor
- Tab navigation (Home, Shop, Cart, Orders, Profile) plus wishlist
- Product list with search, category filters and pagination; product detail with cart/wishlist actions
- Cart quantity updates, coupon, server-computed totals
- Address creation and checkout; real Razorpay Checkout when configured, pending order otherwise
- Order list/detail, tracking, PDF invoice download, cancel and refund request
- PDF invoices use `@capacitor/filesystem` + `@capacitor/share` on native devices (a browser blob
  download does not save files in the Android WebView); browsers keep the blob download path
- Push notification registration on native platforms only

## Platform notes

- iOS project cannot be generated on Windows; run `npm run cap:add:ios` on macOS with Xcode.
- Android build requires Android Studio/SDK; only the native project scaffolding is verified here.
- Backend URL must be edited in `src/environments/environment.ts` for emulator/device/production.
- Several runtime issues were found and fixed during emulator testing:
  1. Push registration crashed startup without Firebase files → gated behind
     `environment.pushNotificationsEnabled = false`.
  2. WebView blocked HTTP calls from an HTTPS origin ("Mixed Content") → `capacitor.config.ts` now
     uses `androidScheme: 'http'` and `android.allowMixedContent: true` for local development.
  3. Android blocked cleartext HTTP → `android:usesCleartextTraffic="true"` added to the manifest.
  4. CORS rejected the WebView origin `http://localhost` → added to `CORS_ALLOWED_ORIGINS`.
  5. Ionic nested shadow-DOM router outlets swallowed native touch events in this WebView →
     replaced with plain Angular `router-outlet`, an HTML tab bar, and plain HTML on every routed
     page. Taps, keyboard and all pages now render and work.

## No secrets

No Firebase files, API keys or credentials are committed. Push notification tokens are never logged
in full (only an 8-character prefix for debugging).
