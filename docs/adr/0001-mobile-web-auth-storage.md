# ADR-0001: Cross-Platform Auth Token Storage (Mobile `expo-secure-store` + Web `sessionStorage`)

- **Status:** Accepted
- **Date:** `2026-12-11`
- **Spec:** [specs/auth-client-mobile-web/spec.md](../../specs/auth-client-mobile-web/spec.md)

## Context

`finance-api` P1.1 introduces Bearer JWT access tokens (15m TTL) and rotating opaque refresh tokens (30d sliding / 90d absolute cap) with `credentials: false` CORS (no cookies). `finance-app` must run cleanly on both **Mobile (iOS/Android)** and **Web** (`react-native-web` + Expo Router). `expo-secure-store` provides hardware-backed Keychain/Keystore storage on iOS and Android, but is not available on Web.

## Decision

1. **In-memory `access_token` & `authEpoch` everywhere (`src/services/tokenStorage.ts`):** Never persist `access_token` to disk or browser storage on any platform. On app launch or browser reload, `useAuthStore.hydrate()` exchanges the stored `refresh_token` for a fresh `access_token`. A monotonic `authEpoch` counter prevents in-flight refreshes or data fetches from resurrecting a logged-out session or leaking a previous user's state.
2. **Platform-split refresh storage (`refreshStore.ts` native default + `refreshStore.web.ts`):**
   - **Native (`refreshStore.ts`):** Persist `refresh_token` exclusively in `expo-secure-store` (`misfinanzas_refresh_token`), satisfying `pack-mobile-rn` rule #1. Treat Keystore read rejections as unauthenticated + best-effort delete. Never use `AsyncStorage` for tokens.
   - **Web (`refreshStore.web.ts`):** Persist `refresh_token` in `window.sessionStorage` (`misfinanzas_refresh_token`) wrapped in `try/catch` (falling back to in-memory only if blocked). Never use `localStorage`, and never bundle `expo-secure-store` into the web target.
3. **Single-flight `401` refresh:** Deduplicate concurrent `401` refresh calls and `hydrate()` in `src/services/api.ts` so parallel requests and StrictMode double-mounts never trigger redundant `/auth/refresh` rotations.

## Consequences

- **Positive:**
  - Hardware-backed encrypted storage on iOS/Android with zero `AsyncStorage` secret leakage and clean Web bundle isolation.
  - On Web, `sessionStorage` automatically clears the refresh token when the browser tab closes, reducing persistent exposure compared to `localStorage`, while preserving sessions across page reloads without requiring a cookie-based BFF.
  - Zero cross-user cache leakage thanks to mandatory `useFinanceStore.reset()` + `authEpoch` guards on logout/expiry.
- **Negative / Tradeoffs:**
  - On Web, `sessionStorage` is readable by JavaScript in the same origin if an XSS vulnerability occurs (mitigated by React's default escaping, zero `dangerouslySetInnerHTML` enforced by S6 grep gate, `finance-api` `ALLOWED_ORIGINS` allowlist, short-lived 15m in-memory access tokens, and server-side refresh token rotation + family reuse revocation).
  - Opening the Web app in a brand-new tab requires logging in again; using browser "Duplicate tab" copies `sessionStorage` so two tabs share one refresh token — if both rotate it >10s apart, backend reuse detection revokes the token family and logs both tabs out (accepted security-over-convenience tradeoff).
