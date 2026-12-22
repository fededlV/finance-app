# Specification: `screen-capture-protection`

- **Change ID:** `screen-capture-protection`
- **Tier:** `Tier 2 (Feature)`
- **Surfaces:** `package.json, src/services/screenCapture.ts, src/services/screenCapture.web.ts, app/_layout.tsx, tests/screenCapture*.test.ts, tests/screen-capture-layout.test.tsx, docs/adr/0003-screen-capture-protection.md, docs/adr/0002-biometric-lock-privacy-mode.md`
- **Product Brief:** `N/A`
- **Status:** `Approved`
- **Approved By:** `Human (fededlV)`
- **Approval Date:** `2026-12-22`
- **Review Gate:** `auto`
- **Baseline Commit:** `ab6a91c`
- **Created:** `2026-12-22`
- **ADR:** [docs/adr/0003-screen-capture-protection.md](../../docs/adr/0003-screen-capture-protection.md)

---

## 1. Objective

Close the residual risk deferred as D10 in [ADR 0002](../../docs/adr/0002-biometric-lock-privacy-mode.md) by enabling OS-level screenshot, screen-recording, and app-switcher preview protection across the entire mobile app (`iOS` and `Android`) via `expo-screen-capture`, covering both authentication screens (login/register) and authenticated screens unconditionally.

## 2. Assumptions & Preconditions

- `A1`: **D1 (human-confirmed `2026-12-22`):** Screen capture protection is always active on iOS and Android whenever the app is running (Opción A); no user toggle or opt-out in `Configuración`.
- `A2`: **D2 (human-confirmed `2026-12-22`):** Protection activates on `RootLayout` mount, covering `hydrating`, `offline`, `(auth)` (login/register), and authenticated screens alike.
- `A3`: Expo SDK 54 (`expo@~54.0.34`) pins `expo-screen-capture` to `~8.0.9` in `expo/bundledNativeModules.json`, which provides `preventScreenCaptureAsync(key)`, `allowScreenCaptureAsync(key)`, `enableAppSwitcherProtectionAsync(blurIntensity)`, and `disableAppSwitcherProtectionAsync()`.
- `A4`: `expo-screen-capture` does not require an `app.json` config plugin, but its library `AndroidManifest.xml` declares `READ_MEDIA_IMAGES` (API 33), `READ_EXTERNAL_STORAGE` (maxSdk 32, already declared by `expo-file-system`), and `DETECT_SCREEN_CAPTURE` (API 34+, normal install-time permission required by `ScreenCaptureModule.kt`'s `ScreenCaptureCallback`). Because `addScreenshotListener` is not used, `app.json` removes `READ_MEDIA_IMAGES` via `expo.android.blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"]` (approved by human) to preserve Google Play photo-permission compliance, while leaving `DETECT_SCREEN_CAPTURE` intact for Android 14+ compatibility.
- `A5`: Native EAS builds are intentionally deferred until after the "Pajarito" rebrand and Figma redesign; real-device verification will be recorded on the next dev/preview build.

### Design Summary

1. **Adapter (`src/services/screenCapture.ts` & `src/services/screenCapture.web.ts`):**
   - Constants: `SCREEN_CAPTURE_KEY = 'misfinanzas-app-wide'`, `APP_SWITCHER_BLUR_INTENSITY = 1`.
   - Native `enableScreenCaptureProtection()`: returns early if `Platform.OS === 'web'`; calls `ScreenCapture.preventScreenCaptureAsync(SCREEN_CAPTURE_KEY)` in `try/catch`; when `Platform.OS === 'ios'`, also calls `ScreenCapture.enableAppSwitcherProtectionAsync(APP_SWITCHER_BLUR_INTENSITY)` in an independent `try/catch`. Never rejects.
   - Native `disableScreenCaptureProtection()`: returns early if `Platform.OS === 'web'`; calls `ScreenCapture.allowScreenCaptureAsync(SCREEN_CAPTURE_KEY)` in `try/catch`; when `Platform.OS === 'ios'`, also calls `ScreenCapture.disableAppSwitcherProtectionAsync()` in an independent `try/catch`. Never rejects.
   - Web (`screenCapture.web.ts`): never imports `expo-screen-capture`; both functions are async no-ops resolving `undefined`.
2. **Root Layout (`app/_layout.tsx`):**
   - Dedicated `useEffect` that returns `undefined` when `Platform.OS === 'web'`, invokes `void enableScreenCaptureProtection()` on mount, and invokes `void disableScreenCaptureProtection()` on unmount.
   - Existing `app-switcher-cover` view stays intact as defense-in-depth when biometric lock is enabled.
3. **Documentation:**
   - [docs/adr/0003-screen-capture-protection.md](../../docs/adr/0003-screen-capture-protection.md) (`Status: Accepted` upon approval) and cross-reference in [docs/adr/0002-biometric-lock-privacy-mode.md](../../docs/adr/0002-biometric-lock-privacy-mode.md) residual risks.

## 3. Acceptance Criteria (Deterministic & Falsifiable)

### `S1`: Dependency, Permissions & Web Bundle Isolation
- **`S1.1`:**
  - **Given:** Updated `package.json` and `app.json`
  - **When:** Inspected via `node -e` and `make scan`
  - **Then:** `package.json` lists `expo-screen-capture` matching `^~8\.0\.`, `app.json` does not declare `READ_MEDIA_IMAGES` or `READ_EXTERNAL_STORAGE` in `expo.android.permissions`, `app.json` includes `"android.permission.READ_MEDIA_IMAGES"` in `expo.android.blockedPermissions`, and `make scan` exits `0` with zero unlisted/expired high/critical advisories.
- **`S1.2`:**
  - **Given:** A completed `make build` dry-run export
  - **When:** The bundle isolation gate runs against `.expo/dry-run/_expo/static/js`:
    ```bash
    js=.expo/dry-run/_expo/static/js
    grep -aq 'preventScreenCaptureAsync' "$js"/android/*.hbc &&
      ! grep -aqE 'preventScreenCaptureAsync|enableAppSwitcherProtectionAsync|ExpoScreenCapture' "$js"/web/*.js
    ```
  - **Then:** The command exits `0` (native Android bundle includes `preventScreenCaptureAsync`; Web bundle contains zero `expo-screen-capture` references).

### `S2`: Screen Capture Adapter Contract
- **`S2.1`:**
  - **Given:** `Platform.OS === 'android'` and mocked `expo-screen-capture`
  - **When:** `enableScreenCaptureProtection()` and `disableScreenCaptureProtection()` are called
  - **Then:** `enable` calls `preventScreenCaptureAsync('misfinanzas-app-wide')` without calling `enableAppSwitcherProtectionAsync`; `disable` calls `allowScreenCaptureAsync('misfinanzas-app-wide')` without calling `disableAppSwitcherProtectionAsync`.
- **`S2.2`:**
  - **Given:** `Platform.OS === 'ios'` and mocked `expo-screen-capture`
  - **When:** `enableScreenCaptureProtection()` and `disableScreenCaptureProtection()` are called
  - **Then:** `enable` calls both `preventScreenCaptureAsync('misfinanzas-app-wide')` and `enableAppSwitcherProtectionAsync(1)`; `disable` calls both `allowScreenCaptureAsync('misfinanzas-app-wide')` and `disableAppSwitcherProtectionAsync()`.
- **`S2.3`:**
  - **Given:** `Platform.OS === 'web'`
  - **When:** Either the native adapter (runtime guard) or `src/services/screenCapture.web.ts` is called
  - **Then:** Both functions resolve `undefined` and zero `expo-screen-capture` methods are invoked (`screenCapture.web.ts` does not import `expo-screen-capture`).
- **`S2.4`:**
  - **Given:** `Platform.OS === 'ios'` where `preventScreenCaptureAsync` or `enableAppSwitcherProtectionAsync` (or their cleanup counterparts) rejects
  - **When:** `enableScreenCaptureProtection()` or `disableScreenCaptureProtection()` is called
  - **Then:** The function resolves without throwing, and a failure in the first native call does not skip the second native call.

### `S3`: RootLayout Lifecycle & Regression Safety
- **`S3.1`:**
  - **Given:** `RootLayout` on `android` or `ios` with `biometricLockEnabled: false` and `privacyMode: false`
  - **When:** Mounted in each auth state (`hydrating`, `unauthenticated`, `offline`, `authenticated`) and then unmounted
  - **Then:** `enableScreenCaptureProtection()` is called once on mount and `disableScreenCaptureProtection()` is called once on unmount.
- **`S3.2`:**
  - **Given:** `RootLayout` on `web`
  - **When:** Mounted and unmounted
  - **Then:** Neither `enableScreenCaptureProtection()` nor `disableScreenCaptureProtection()` is called.
- **`S3.3`:**
  - **Given:** Existing P1.2 and P1.3 root-layout suites (`tests/auth-guard.test.tsx`, `tests/app-lock.test.tsx`)
  - **When:** `make test` executes
  - **Then:** All existing tests pass with zero regressions.

### `S4`: Full Verification Gate
- **`S4.1`:**
  - **Given:** All task slices (`T1`, `T2`) completed
  - **When:** `make fmt && make lint && make test && make scan && make build` executes
  - **Then:** Every command exits `0` with zero new `oxlint` warnings.

## 4. Non-Functional Requirements

| Axis | Target / Justification |
| :--- | :--- |
| **Performance** | `<= 1` async bridge call on Android (`<= 2` on iOS) at root mount/unmount; zero per-render or per-navigation overhead. |
| **Security** | Enables OS `FLAG_SECURE` on Android and native screenshot/app-switcher protection on iOS across all screens including auth; strips `READ_MEDIA_IMAGES` via `expo.android.blockedPermissions` (only normal install-time `DETECT_SCREEN_CAPTURE` on Android 14+ and pre-existing `READ_EXTERNAL_STORAGE` maxSdk 32 from `expo-file-system` remain). |
| **Accessibility** | `N/A`: OS window flag / app-switcher blur does not alter screen-reader tree or touch targets. |
| **Privacy/PII** | Prevents OS screenshots, recordings, and recents thumbnails from capturing passwords or financial balances; logs zero PII. |
| **Availability** | Lazy module load (`require('expo-screen-capture')`) and independent `try/catch` blocks around every native call guarantee that missing native bindings (older dev clients) or call-time rejections never crash the app or block login; emits PII-free `__DEV__` warnings. |
| **Cost** | Zero new paid infrastructure or third-party services. |
| **Compatibility** | Expo SDK 54 pinned (`~8.0.9`); Web bundle strictly isolated via `.web.ts` split and runtime `Platform.OS` guards. |

## 5. Risks, Edge Cases & Failure Modes

- **Risk 1 (Deferred physical-device check):** Real-device `FLAG_SECURE` and iOS App Switcher blur cannot be verified in Jest; manual checks (Android screenshot blocked on Login & Dashboard, Android Recents blank; iOS App Switcher blurred) are deferred until the next dev/preview build after the "Pajarito" rebrand.
- **Risk 2 (Native call rejection):** On unsupported simulators or broken native bindings, `expo-screen-capture` could reject; independent `try/catch` blocks ensure the app fails open rather than crashing.
- **Risk 3 (Web bundler leakage):** Importing `expo-screen-capture` directly in `app/_layout.tsx` could pull native code into Web; mitigated by `screenCapture.web.ts` and enforced by the `S1.2` bundle isolation gate.

## 6. Boundaries & Out of Scope

- **In Scope:** `expo-screen-capture@~8.0.x` dependency, `src/services/screenCapture.{ts,web.ts}`, `app/_layout.tsx` mount/unmount wiring, Jest unit/component tests, ADR 0003, and ADR 0002 residual-risk update.
- **Out of Scope:** `addScreenshotListener` and `READ_MEDIA_IMAGES`/`READ_EXTERNAL_STORAGE` permissions; Settings UI toggle or per-screen exemptions; Web screenshot blocking; EAS native builds/releases.
