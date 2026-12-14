# Handoff: `auth-client-mobile-web` (`finance-app`)

- **Current Phase:** Completed & Cross-Vendor Verified (`2026-12-12`)
- **Risk Tier:** Tier 3 (Critical)
- **Author Vendor:** Antigravity / Gemini
- **Reviewer:** Claude Code (`architect/spec-challenge` + `reviewer/adversarial-diff-review`)

## Context & Decisions
- **Backend Dependency:** `finance-api` P1.1 (`feat/api-auth-multiuser`, PR #7) provides `/auth/{register,login,refresh,logout,logout-all,me}` with `HS256` JWT (15m) + rotating opaque refresh tokens (30d sliding / 90d absolute cap, 10s concurrent grace window).
- **Platforms:** Mobile (iOS/Android) + Web (Expo Router + `react-native-web`).
  - Baseline web export verified (`2026-12-11`): `EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL=https://example.invalid npx --no-install expo export --platform web --output-dir .expo/dry-run-web` → exit `0` (`_expo/static/js/web/entry-b907c4ca852eed2ccaa66d155aab04aa.js`, `3.47 MB`, `index.html`, `1956 modules`).
- **Token Storage:** `access_token` + `authEpoch` strictly in memory; `refresh_token` via platform-split modules (`refreshStore.ts` native default → `expo-secure-store`, `refreshStore.web.ts` → `window.sessionStorage` with `try/catch` memory fallback).
- **Env Hygiene:** Untrack `.env.development` and `.env.production`, ignore `.env*` except `.env.example`; human Ask First step to provision `EXPO_PUBLIC_API_URL` in EAS (`eas env:create`).

## T0 Spec-Challenge Findings Disposition (Round 1 — Verdict: NOT READY)
- **B1 (`make build` wiping Android output + CI check):** Fixed — single command `expo export --platform android --platform web --output-dir .expo/dry-run` (clean before only) + `.github/workflows/ci.yml` updated in T1a to check both Android `*.hbc` and Web artifacts.
- **B2 (Untracking `.env.production` breaking EAS cloud builds):** Fixed — added human Ask First step for `eas env:create` + rollback guidance in §1.1 & §3.
- **B3 (Logout during in-flight refresh & `fetchDatos` race):** Fixed — added monotonic `authEpoch` counter guarding both token writes after `/auth/refresh` and `set()` after `fetchDatos()` awaits; added S3/S4 assertions.
- **I1 (Refresh failure matrix):** Fixed — explicit handling for `400`/`401`/`403` vs `429`/`5xx`/`NetworkError`, retry-401 no-loop, and stale-token immediate retry.
- **I2 (`exportarPeriodoExcel` raw `fetch`):** Fixed — shared `authorizedFetch` helper used by both `request()` and `exportarPeriodoExcel()`.
- **I3 (`hydrate()` offline state & StrictMode double-mount):** Fixed — explicit `status: 'offline'` with retry UI and shared single-flight `hydrate()` + `refreshAccessTokenSingleFlight()`.
- **I4 (`useFinanceStore.reset()` fields):** Fixed — exported `INITIAL_FINANCE_STATE` covering `isLoading`, `balance`, `categoriaFrecuencia`, `comparativa`, and all data fields with deep-equality assertion in S4.
- **I5 (Expo Router 6 `Stack.Protected` & `editar-transaccion`):** Fixed — mandated `Stack.Protected guard` in `app/_layout.tsx` and declared `editar-transaccion` under authenticated guard.
- **I6 (`Alert.alert` on Web):** Fixed — `confirmAction`/`notifyMessage` for auth/config/export screens; remaining legacy screen `Alert.alert` calls explicitly listed in Out of Scope.
- **I7 (Skia/Victory Native charts on Web):** Fixed — explicitly listed in Out of Scope for dedicated Web UI polish phase.
- **I8 (Slice line limits `<= 400`):** Fixed — split T2a (`T2a-1`, `T2a-2`) and T3a (`T3a-1`, `T3a-2`); noted generated `package-lock.json` excluded from authored line limit.
- **I9 (`expo-secure-store` read failure + Jest mock):** Fixed — Keystore read rejection returns `null` + best-effort delete; explicit `jest.mock('expo-secure-store')` in tests.
- **M1–M8:** All folded in (`git check-ignore`, `npx expo install`, `.native.ts`/`.web.ts` split, web base64 Blob/anchor cleanup, ngrok test assertion, baseline web command evidence, `dangerouslySetInnerHTML` S6 grep check, T0 session recorded).

### Round 2 (Verdict: NOT READY — 1 Blocking, 4 Important, 3 Minor)
- **BL-1 (TS2307 on `./refreshStore` with `.native.ts`):** Fixed — renamed `refreshStore.native.ts` → `refreshStore.ts` (native default; Metro overrides with `refreshStore.web.ts` on Web).
- **I-1 (Post-await `set()` in `fetchDatos` catch & `fetchComparativa`):** Fixed — guarded every post-await `set()` with `authEpoch` and added S4 test assertions.
- **I-2 (`app/index.tsx` unguarded landing route):** Fixed — made `app/index.tsx` a pure `<Redirect>` based on `status` and specified exact routes per status in S5.
- **I-3 (Jest Web branch testing in `react-native-env`):** Fixed — split Web unit tests (`tests/refreshStore.web.test.ts` and `tests/platform.web.test.ts`) with `@jest-environment jsdom` docblock.
- **I-4 (Pre-existing `oxlint` warnings baseline):** Fixed — S6 requires zero lint errors, total `oxlint` warnings `<= 6` baseline (4 in `app/(tabs)/_layout.tsx`, 2 in `app/_layout.tsx`), and no new warning in any touched file.
- **M-1..M-3:** Documented duplicate-tab `sessionStorage` family-revocation tradeoff in ADR-0001, specified offline "Ir a iniciar sesión" calls `logout()`, and accepted cold-start deep links landing on `/(tabs)` after login.

### Round 3 (Verdict: 0 Blocking — cleared for human approval after I-4 wording fix)
- Confirmed BL-1, I-1, I-2, I-3, M-1..M-3 resolved against the installed toolchain (`expo-secure-store ~15.0.8`, `expo-router 6.0.23` `Stack.Protected`, `jest-environment-jsdom 29.7.0`, `expo export --platform android --platform web`).
- Folded exact I-4 baseline wording (`<= 6` warnings: 4 in `app/(tabs)/_layout.tsx`, 2 in `app/_layout.tsx`; zero new warnings) plus 3 minor items (`RootLayout` does not mount `<Stack>` during `hydrating`/`offline`; mutations skip chained `fetchDatos()` on `authEpoch` mismatch; `T0-R3` logged).

## Verification Evidence
- Cross-vendor Spec-Challenge (`T0-R3`, `claude`) → **0 Blocking**; exact I-4 + minor polish applied per auditor's sign-off.
- Human `Status: Approved` obtained (`2026-12-12`).
- `git ls-files '.env*'` → `.env.example` only; `git check-ignore .env.development .env.production` → exit `0`
- `grep -rn "dangerouslySetInnerHTML" app/ src/` → `0` matches
- `make fmt` → PASS (`oxfmt --check`, 54 files)
- `make lint` → PASS (`oxlint` 6 baseline warnings / 0 new warnings / 0 errors + `tsc --noEmit`)
- `make test` → PASS (Jest 11 suites / 52 tests passed, including native + jsdom web tests)
- `make scan` → PASS (`total_high_critical: 24`, `baseline_count: 24`, `unlisted: []`, `expired: []`)
- `make build` → PASS (Android `6.46 MB .hbc` + Web `4.03 MB .js` + `index.html` exported in single dry-run)
- Cross-vendor Adversarial Diff Review (`T4`, `claude`, `reviewer/adversarial-diff-review@v2`) → **0 Critical/High defects**; caught 3 Medium concurrency defects (**M1–M3**) + test gaps, all remediated and re-verified:
  - **M1:** Added `authEpoch` checks after every `await` inside `fetchDatos` so logout never fires unauthenticated follow-up calls.
  - **M2:** Updated `logoutAll()` to capture `accessToken`, call `bumpAuthEpoch()` + `clearTokens()` + `reset()` immediately, and fire remote `POST /auth/logout-all` best-effort afterward.
  - **M3:** Added `authEpoch` checks in `executeRefresh` before calling `notifySessionExpired()` on empty-token / `400`/`401`/`403` branches and after `setRefreshToken`, preventing a stale refresh failure from wiping a newly logged-in user's session.
  - Pre-PR gate re-run on `6245146` (cold Jest cache, as in CI) surfaced a flaky `5000 ms` timeout on the first `render()` of `tests/auth-screens.test.tsx` / `tests/auth-guard.test.tsx` (cold transform cost, not logic). Fixed by setting `testTimeout: 20000` in `jest.config.js`; full gate re-run twice with `jest --clearCache` → PASS (11 suites / 52 tests).
  - Strengthened `tests/api-auth-refresh.test.ts` (strict `Bearer fresh-jwt` retry check, `400`/`403`/`500` refresh responses, M3 cross-user refresh-fail protection) and `tests/useAuthStore.test.ts` (M1 `fetchDatos` success-path abort check).

## Delegation Sessions

| Task | Agent | Model | Session ID | Worktree | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T0 (R1) | claude | default | spec-challenge (task-380) | - | 2026-12-11 |
| T0-R2 | claude | - | 6f229097-c91c-4c24-9d44-aa930aafde8c | - | 2026-12-12 |
| T0-R3 | claude | - | b3303ed4-b697-4357-8d05-ee404e2d8458 | - | 2026-12-12 |
| T4 | claude | - | d5574b79-5d82-4398-b46a-0dbd3d53fdc0 | - | 2026-12-12 |

## Prompt Versions

| Task | Prompt ID | Version | Notes |
| :--- | :--- | :--- | :--- |
| T0 (R1) | architect/spec-challenge | v1 | Caught B1–B3, I1–I9, M1–M8; all folded into revised spec |
| T0-R2 | architect/spec-challenge | v1 | Caught BL-1 (`refreshStore.ts` base file), I-1..I-4, M-1..M-3; all folded in |
| T0-R3 | architect/spec-challenge | v1 | 0 Blocking; confirmed BL-1, I-1..I-3, M-1..M-3; exact I-4 wording + 3 minors folded in |
| T4 | reviewer/adversarial-diff-review | v2 | 0 Critical/High; remediated M1–M3 session concurrency defects + strengthened S3/S4 tests |
