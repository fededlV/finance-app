# ADR 0003: App-Wide Native Screen Capture & App-Switcher Protection

- **Status:** Accepted
- **Date:** `2026-12-22`
- **Spec:** [specs/screen-capture-protection/spec.md](../../specs/screen-capture-protection/spec.md)

## Context

[ADR 0002](./0002-biometric-lock-privacy-mode.md) introduced a local biometric app lock and Privacy Mode, but explicitly deferred OS-level screenshot and app-switcher protection (D10). On Android, the OS can capture the recents thumbnail before a JS `AppState` cover renders, and screenshots remain possible across the entire app (including login/register and financial dashboards).

## Decision

1. **Use `expo-screen-capture` (`~8.0.x`) unconditionally on mobile.** On `RootLayout` mount (iOS and Android), call `preventScreenCaptureAsync('misfinanzas-app-wide')` (which sets `FLAG_SECURE` on Android and prevents screenshots/recordings on iOS) and, on iOS, `enableAppSwitcherProtectionAsync(1)` to blur the App Switcher snapshot natively.
2. **Cover auth screens too.** Protection starts at the root layout rather than only when authenticated, protecting login/register credentials alongside financial data.
3. **No screenshot listeners; strip `READ_MEDIA_IMAGES` via `blockedPermissions`.** We do not call `addScreenshotListener`. Because `expo-screen-capture`'s internal `AndroidManifest.xml` still declares `READ_MEDIA_IMAGES` (API 33), `READ_EXTERNAL_STORAGE` (maxSdk 32, already present via `expo-file-system`), and `DETECT_SCREEN_CAPTURE` (API 34+, normal install-time permission required by `ScreenCaptureModule.kt`), we configure `expo.android.blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"]` in `app.json` so the merged APK does not request photo-library access on Google Play, while keeping `DETECT_SCREEN_CAPTURE` intact for Android 14+ compatibility.
4. **Platform-split adapter + runtime Web guard.** `src/services/screenCapture.web.ts` keeps `expo-screen-capture` out of the Web bundle, backed by a `Platform.OS === 'web'` check in `screenCapture.ts` and `app/_layout.tsx`.
5. **Best-effort, non-crashing lifecycle.** `expo-screen-capture` is loaded lazily inside `try/catch`, and each native call is guarded independently with PII-free `__DEV__` warnings so missing native bindings (older dev clients) or call-time errors never crash the app or block authentication.

## Alternatives Considered

- **Enable only when biometric lock or Privacy Mode is ON:** leaves balances and credentials exposed by default; rejected in favor of always-on protection (D1).
- **Add a Settings toggle:** adds UI surface before the planned "Pajarito" Figma redesign without a clear user need; rejected (D1).
- **Remove the JS `app-switcher-cover` view from `app/_layout.tsx`:** kept as zero-cost defense-in-depth when biometric lock is enabled.

## Consequences

- Android screenshots, screen recordings, and recents thumbnails are blocked at the OS window level (`FLAG_SECURE`) across all screens.
- iOS screenshots/recordings are blocked and the App Switcher preview is blurred natively.
- Web behavior is unchanged (no OS-level screenshot blocking exists in browsers).
- Native verification on a physical device requires a dev/preview build (deferred until after the "Pajarito" rebrand).
