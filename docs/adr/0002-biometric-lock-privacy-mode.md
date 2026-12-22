# ADR 0002: Local Biometric App Lock (Mobile) & Device-Scoped Privacy Mode

- **Status:** Accepted
- **Date:** `2026-12-14` (revised `2026-12-16`)
- **Spec:** [specs/biometric-lock-privacy-mode/spec.md](../../specs/biometric-lock-privacy-mode/spec.md)

## Context

P1.2 gives `finance-app` a server-authenticated session (in-memory access token, refresh token in `expo-secure-store` / `sessionStorage`). Anyone holding an unlocked phone can still open the app and read balances. Users also want to hide amounts in public without logging out.

## Decision

1. **Lock is a local UI gate, not a credential.** `expo-local-authentication` re-gates an existing session; tokens are neither encrypted with nor bound to biometrics. This keeps the P1.2 refresh flow untouched and avoids Keystore-invalidation lockouts when biometrics change.
2. **Overlay, not unmount.** The lock renders above the mounted `Stack`, preserving navigation and in-progress forms across background/resume. The content underneath is cut off from touch, accessibility, the Android Back button, and the keyboard.
3. **Fail-closed.** Protected content does not render until preferences are loaded. An enabled lock starts locked on cold start, a failed preference read counts as enabled, a clock that moved backwards locks, and any prompt error keeps the lock. `Cerrar sesión` is always available, so failing closed cannot trap the user.
4. **Mobile-only (D1).** The `.web.ts` split keeps `expo-local-authentication` out of the Web bundle, and runtime `Platform.OS` guards back it up.
5. **Preference scoping.** The lock preference is session-scoped (cleared at every session boundary, including login and rejected hydration) in `expo-secure-store`. Privacy Mode is device-scoped (`expo-secure-store` native, `localStorage` Web — non-secret UI preference).
6. **One masking component.** All displayed amounts go through `MoneyText`, so sign, digits, and accessibility text are masked in one place.

## Alternatives Considered

- **SecureStore `requireAuthentication` on the refresh token:** stronger binding, but biometric enrollment changes invalidate the key and force re-login; also unavailable on Web. Rejected for this phase.
- **PIN fallback / Web lock:** rejected by product decision D1 (scope and secret-handling cost).
- **Unmounting the navigator while locked:** simpler isolation but loses form state on every resume. Rejected.
- **Treating a failed lock-preference read as disabled:** avoids an unexpected prompt, but lets a storage fault remove the lock. Rejected.
- **`expo-screen-capture` / `FLAG_SECURE` now:** deferred (D10) to keep this change to one new native module.

## Consequences

- The lock protects against casual physical access, not a compromised device or a debugger. A rooted device can bypass the UI gate; the server session remains the real security boundary.
- Face ID testing needs a development build (Expo Go lacks `NSFaceIDUsageDescription`).

### Accepted Residual Risks

- **Screenshots and Android recents (D10):** ~~screenshots are not blocked, and Android may capture the recents thumbnail before the cover renders.~~ **Resolved by [ADR 0003](./0003-screen-capture-protection.md)** (`expo-screen-capture` app-wide on mobile).
- **Native alerts:** a native `Alert` that was already open (such as the delete confirmation) stays above the overlay after a lock and remains actionable. These alerts show no amounts.
- **Device credential:** anyone who knows the device PIN can unlock the app (D4).
- **Wall clock:** someone with the unlocked phone could set the clock back to shorten the measured background time, without going earlier than the moment the app was backgrounded.
- **Relative indicators:** percentages, progress bars, and chart proportions stay visible in Privacy Mode.
