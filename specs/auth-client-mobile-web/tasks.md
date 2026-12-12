# Tasks: `auth-client-mobile-web` (`finance-app`)

- **Spec:** [spec.md](./spec.md)
- **Risk Tier:** Tier 3 (Critical — all slices inherit Tier 3 governance, mandatory cross-vendor Spec-Challenge, `<= 400` authored changed lines per commit [excluding generated `package-lock.json`], and `make fmt && make lint && make test` green on every slice)

## Task Slices

### T0 — Cross-Vendor Spec-Challenge (Pre-Approval Gate)
- **Scope:**
  - Run read-only cross-vendor Spec-Challenge (`ai-delegate claude --prompt-id architect/spec-challenge`) against `specs/auth-client-mobile-web/{spec,tasks,handoff}.md` and `docs/adr/0001-mobile-web-auth-storage.md`.
  - Fold all Blocking/Important findings and obtain explicit human `Status: Approved` before T1a.
- **Verification:** Verdict `READY FOR APPROVAL` + human `Status: Approved`.

### T1a — Install `expo-secure-store`, Untrack `.env.*` & Dual-Platform Build/CI (`<= 400` authored lines)
- **Scope:**
  - Run `npx expo install expo-secure-store` (SDK 54 `~15.0.8`) and add `"expo-secure-store"` to `app.json` `plugins`.
  - Untrack `.env.development` and `.env.production` (`git rm --cached`), update `.gitignore` (`.env*`, `!.env.example`), create `.env.example`.
  - Update `Makefile` `build` target to clean `.expo/dry-run` before and run a single `expo export --platform android --platform web --output-dir .expo/dry-run`.
  - Update `.github/workflows/ci.yml` `build-dry-run` job to assert both Android (`*.hbc`) and Web (`index.html` + `_expo/static/js/web/*.js`) artifacts.
- **Verification:** `git ls-files '.env*'` + `git check-ignore .env.development .env.production` + `make fmt && make lint && make test && make scan && make build`.

### T1b — Platform-Split Token Storage, `authEpoch` & Auth Types (`<= 400` lines)
- **Scope:**
  - Create `src/types/auth.ts`.
  - Create `src/services/refreshStore.ts` (native default using `expo-secure-store` with Keystore error recovery), `src/services/refreshStore.web.ts` (`sessionStorage` with `try/catch` memory fallback), and `src/services/tokenStorage.ts` (in-memory `access_token` + `authEpoch` + `./refreshStore` delegate).
  - Add `tests/tokenStorage.test.ts` (default `jest-expo` with explicit `jest.mock('expo-secure-store')` for native) and `tests/refreshStore.web.test.ts` (`@jest-environment jsdom`, importing `refreshStore.web.ts` directly) verifying S2 for both platforms.
- **Verification:** `make fmt && make lint && make test`

### T2a-1 — Auth API Methods, Shared `authorizedFetch` & Remove `ngrok` Header (`<= 400` lines)
- **Scope:**
  - Update `src/services/api.ts`: remove `'ngrok-skip-browser-warning'`, add `401`/`403`/`429` to `HANDLED_ERROR_STATUSES`, add shared `authorizedFetch` used by both `request()` and `exportarPeriodoExcel()`, and add auth methods (`register`, `login`, `refresh`, `logout`, `logoutAll`, `getMe`).
  - Update `tests/api.test.ts` (including asserting `'ngrok-skip-browser-warning'` is absent even for ngrok URLs and verifying Bearer header injection).
- **Verification:** `make fmt && make lint && make test`

### T2a-2 — Single-Flight `401` Refresh, `authEpoch` Race Guard & S3 Tests (`<= 400` lines)
- **Scope:**
  - Add single-flight `refreshAccessTokenSingleFlight()`, `setUnauthorizedHandler()`, stale-token retry optimization, `authEpoch` logout-during-refresh discard guard, and exact failure matrix (`400`/`401`/`403` vs `429`/`5xx`/`NetworkError`, no retry loop) in `src/services/api.ts`.
  - Add S3 tests in `tests/api-auth-refresh.test.ts` covering concurrent 401 single-flight, stale-token retry, logout-during-refresh discard, `400`/`401`/`403` vs `429`/`5xx`/`NetworkError`, retry-401 no-loop, and `exportarPeriodoExcel` 401 retry.
- **Verification:** `make fmt && make lint && make test`

### T2b — Auth Store (`useAuthStore`) & `useFinanceStore` Reset + Epoch Guard (`<= 400` lines)
- **Scope:**
  - Export `INITIAL_FINANCE_STATE`, add `reset()`, and add `authEpoch` stale-response guards on every post-await `set()` (`fetchDatos` try & catch, `fetchComparativa`, and async mutations) in `src/store/useFinanceStore.ts`.
  - Create `src/store/useAuthStore.ts` (`hydrating | authenticated | unauthenticated | offline`, single-flight `hydrate()`, `login`, `register`, `logout`, `logoutAll`, `setUnauthorizedHandler` wiring).
  - Add `tests/useAuthStore.test.ts` covering S4 (double-mount `hydrate`, offline state, logout/logoutAll/expiry deep-equal reset to `INITIAL_FINANCE_STATE`, in-flight `fetchDatos` try/catch and `fetchComparativa` discard on logout).
- **Verification:** `make fmt && make lint && make test`

### T3a-1 — Auth Screens (`login`, `register`) & Screen Tests (`<= 400` lines)
- **Scope:**
  - Create `app/(auth)/_layout.tsx`, `app/(auth)/login.tsx`, `app/(auth)/register.tsx` (responsive mobile+web layout, Zod validation, API error banners, optional collapsible `claim_token`).
  - Add `tests/auth-screens.test.tsx` covering validation, submit flows, and API error rendering.
- **Verification:** `make fmt && make lint && make test`

### T3a-2 — Root `Stack.Protected` Guard, `editar-transaccion` Registration & Guard Tests (`<= 400` lines)
- **Scope:**
  - Update `app/_layout.tsx` (mount `hydrate()`, loading & offline-retry UI with `logout()` on "Ir a iniciar sesión", Expo Router 6 `Stack.Protected` guarding `(tabs)`, `agregar-transaccion`, `editar-transaccion`, and `(auth)`) and `app/index.tsx` (`<Redirect>` based on auth `status`).
  - Add `tests/auth-guard.test.tsx` verifying `app/index.tsx` redirect and `Stack.Protected` guard props for `hydrating`, `offline`, `unauthenticated`, and `authenticated` states (including `/agregar-transaccion` and `/editar-transaccion`).
- **Verification:** `make fmt && make lint && make test`

### T3b — Mobile+Web Platform Helpers, Profile/Logout & Web XLSX Export (`<= 400` lines)
- **Scope:**
  - Create `src/utils/platform.ts` (`confirmAction`, `notifyMessage`, `exportXlsxBase64` for Native + Web).
  - Update `app/(tabs)/configuracion.tsx` (real user name/email/initial, wired `logout` + `logoutAll` via `confirmAction`).
  - Update `app/(tabs)/resumen.tsx` (use `exportXlsxBase64` and `notifyMessage`).
  - Add `tests/platform.test.ts` (Native branch) and `tests/platform.web.test.ts` (`@jest-environment jsdom` with `Platform.OS = 'web'`, Web branch).
- **Verification:** `make fmt && make lint && make test && make scan && make build`

### T4 — Docs Sync & Cross-Vendor Adversarial Diff Review (`<= 400` lines)
- **Scope:**
  - Update `README.md`, `AGENTS.md`, and `docs/reverse-spec-report.md` (document auth flow, `.env.example`, EAS `eas env:create` requirement, Mobile+Web storage model, `ALLOWED_ORIGINS` coordination, and mark P1.2 items resolved).
  - Run `grep -rn "dangerouslySetInnerHTML" app/ src/` (must return 0) and full quality gate (`make fmt && make lint && make test && make scan && make build`).
  - Run read-only cross-vendor adversarial diff review (`ai-delegate claude --prompt-id reviewer/adversarial-diff-review`) against `main..HEAD` + parent verification evidence.
- **Verification:** Full gate green + Claude adversarial verdict PASS.
