# Spec: Multi-User Auth Client, Secure Storage, Mobile+Web Compatibility & `.env` Hygiene (`finance-app`)

- **Change:** `auth-client-mobile-web` (P1.2)
- **Status:** Approved
- **Risk Tier:** Tier 3 (Critical — introduces `**/auth/**`, credential/token storage via `expo-secure-store` & web `sessionStorage`, removes tracked `.env.*` files, modifies `.github/workflows/ci.yml`, `app/_layout.tsx`, `src/services/api.ts`, `package.json`, `app.json`, and `Makefile`, matching `AGENTS.md` High-Risk Surfaces and `pack-mobile-rn` rules)
- **Date:** `2026-12-11`
- **ADR:** [docs/adr/0001-mobile-web-auth-storage.md](../../docs/adr/0001-mobile-web-auth-storage.md)

## 1. Goal & Scope

Connect `finance-app` (supporting both **Mobile iOS/Android** and **Web**) to `finance-api` P1.1 multi-user authentication (`/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/me`), store refresh tokens securely per platform (`expo-secure-store` on iOS/Android, `sessionStorage` on Web; `access_token` strictly in memory on all platforms), implement single-flight automatic `401` token refresh with `authEpoch` race protection, gate all protected routes and deep links behind Expo Router 6 `Stack.Protected`, make auth/config logout confirmations and XLSX export work cleanly on both Mobile and Web, and untrack `.env.development` / `.env.production` from Git.

### In Scope

1. **Dependency, `.env` Hygiene & Dual-Platform Build/CI (`package.json`, `app.json`, `.gitignore`, `.env.example`, `Makefile`, `.github/workflows/ci.yml`) (B1, B2, M1, M2):**
   - Install `expo-secure-store` via `npx expo install expo-secure-store` (SDK 54 pins `~15.0.8`) and register `"expo-secure-store"` in `app.json` `plugins`.
   - Untrack `.env.development` and `.env.production` (`git rm --cached`), add `.env*` + `!.env.example` to `.gitignore`, and commit `.env.example` documenting `EXPO_PUBLIC_API_URL` (zero real secrets). Note: no Git history rewrite is needed because those files contain only public `EXPO_PUBLIC_API_URL` values already shipped in client bundles (M1).
   - **EAS Cloud Build Prerequisite (B2 — Ask First, human-executed):** Because `eas.json` defines no `env` block and EAS ignores `.gitignore`d files, before the next EAS cloud build a human MUST provision `EXPO_PUBLIC_API_URL` via `eas env:create --name EXPO_PUBLIC_API_URL --value <url> --environment production` (and `preview`/`development`), or add explicit non-secret `env` blocks in `eas.json`.
   - **Dual-Platform `Makefile` `build` & CI check (B1):**
     - Update `Makefile` `build` to clean `.expo/dry-run` **before** (never after) and run a single combined command:
       `EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL=https://example.invalid npx --no-install expo export --platform android --platform web --output-dir .expo/dry-run`
       (avoids `expo export` wiping Android output on a second invocation).
     - Update `.github/workflows/ci.yml` `build-dry-run` job to assert **both** Android (`*.hbc`) AND Web (`index.html` + `_expo/static/js/web/*.js`) artifacts exist in `.expo/dry-run`.

2. **Platform-Split Token Storage & `authEpoch` (`src/services/tokenStorage.ts`, `src/services/refreshStore.ts`, `src/services/refreshStore.web.ts`) (B3, BL-1, I9, M3):**
   - `access_token` and monotonic `authEpoch` counter live **strictly in memory** in `src/services/tokenStorage.ts` (never written to disk, `AsyncStorage`, `localStorage`, or `sessionStorage`).
   - Platform-specific refresh-token persistence via Metro/Expo `.web.ts` override (TypeScript resolves `./refreshStore` cleanly without TS2307, while Metro bundles `refreshStore.web.ts` on Web so Web never resolves `expo-secure-store` — BL-1, M3):
     - `refreshStore.ts` (native default): uses `expo-secure-store` (`setItemAsync`, `getItemAsync`, `deleteItemAsync`) with key `misfinanzas_refresh_token`. On `getItemAsync` failure (e.g. Android Keystore invalidation — I9), catches the error, performs best-effort `deleteItemAsync`, and returns `null`.
     - `refreshStore.web.ts`: uses `window.sessionStorage` with key `misfinanzas_refresh_token` (never `localStorage`), wrapped in `try/catch` falling back to an in-memory variable if `sessionStorage` is unavailable/throws.
   - Exported API: `getAccessToken()`, `setAccessToken(token)`, `getRefreshToken()`, `setRefreshToken(token)`, `clearTokens()`, `getAuthEpoch()`, `bumpAuthEpoch()`.

3. **Authenticated API Client, Shared `authorizedFetch` & Single-Flight `401` Refresh (`src/services/api.ts`, `src/types/auth.ts`) (B3, I1, I2, M5):**
   - Add auth types in `src/types/auth.ts` (`UsuarioPublico`, `AuthSessionResponse`, `AuthTokensResponse`, `LoginInput`, `RegisterInput`).
   - Add auth endpoints on `api`: `register(input)`, `login(input)`, `refresh(refreshToken)`, `logout(refreshToken)`, `logoutAll()`, `getMe()`.
   - Remove `'ngrok-skip-browser-warning'` from `getDefaultHeaders` (even for ngrok URLs — M5).
   - Add `401`, `403`, `429` to `HANDLED_ERROR_STATUSES`.
   - Implement a single shared `authorizedFetch(path, options)` helper used by **both** `request()` and `exportarPeriodoExcel()` (I2):
     - Attaches `Authorization: Bearer <accessToken>` when an access token is in memory.
     - Captures `usedAccessToken` and `epochAtStart = getAuthEpoch()` before issuing `fetch`.
     - **Single-flight `401` refresh & exact failure matrix (B3, I1):**
       - Applies to all protected requests (excluding `/auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`).
       - If a request returns `401` and `getAccessToken()` has **already changed** since `usedAccessToken` (a refresh already finished while this request was in flight): retry once with the new token without starting a second `/auth/refresh` (I1).
       - Otherwise, share one module-level `refreshInFlight` promise across concurrent `401`s (and `hydrate()` — I3) so parallel calls send **at most one** `POST /auth/refresh`.
       - **Epoch guard (B3):** Capture `epochBefore = getAuthEpoch()` before calling `/auth/refresh`. If `getAuthEpoch() !== epochBefore` when `/auth/refresh` resolves (e.g. user tapped logout mid-refresh), **discard** the rotated tokens (do NOT write them to storage or memory) and throw `ApiError('Sesión cerrada.', 401)`.
       - If `/auth/refresh` returns `400`, `401`, or `403` (or no refresh token exists): `bumpAuthEpoch()`, `clearTokens()`, invoke `onUnauthorized()` once, and throw `ApiError('Sesión expirada. Iniciá sesión nuevamente.', 401)` (I1).
       - If `/auth/refresh` returns `429`, `5xx`, or `NetworkError`: **keep** stored refresh token, do **not** fire `onUnauthorized()`, and propagate the error (I1).
       - If the retried request (`retried === true`) still returns `401`: `bumpAuthEpoch()`, `clearTokens()`, invoke `onUnauthorized()` once, and throw `ApiError('Sesión expirada. Iniciá sesión nuevamente.', 401)` (no loop — I1).
   - Expose `refreshAccessTokenSingleFlight()` so `useAuthStore.hydrate()` reuses the exact same single-flight lock (I3).

4. **Auth Store & Financial Store Isolation (`src/store/useAuthStore.ts`, `src/store/useFinanceStore.ts`) (B3, I3, I4):**
   - `useAuthStore` (Zustand):
     - State: `status: 'hydrating' | 'authenticated' | 'unauthenticated' | 'offline'`, `user: UsuarioPublico | null`, `error: string | null`, `submitting: boolean`.
     - `hydrate()`: deduplicated with an in-flight lock (immune to React 19 StrictMode double-mount — I3). Reads `refresh_token`; if absent → `'unauthenticated'`. If present → calls `refreshAccessTokenSingleFlight()` + `api.getMe()` → `'authenticated'` + `user`. On `400`/`401`/`403` → `bumpAuthEpoch()` + `clearTokens()` + `useFinanceStore.getState().reset()` + `'unauthenticated'`. On `NetworkError`/`429`/`5xx` → **keeps** stored refresh token and sets `status: 'offline'` with a friendly retry message (I3).
     - `login(email, password)` & `register(nombre, email, password, claimToken?)`: call API, `bumpAuthEpoch()`, persist `refresh_token`, set `access_token` + `user` + `'authenticated'`.
     - `logout()` & `logoutAll()`: `bumpAuthEpoch()` immediately (invalidating any in-flight `refresh` or `fetchDatos` — B3), best-effort API call, **always** `clearTokens()` + `useFinanceStore.getState().reset()` + `'unauthenticated'`.
     - Wires `setUnauthorizedHandler` in `api.ts` so mid-session `401` expiry runs `reset()` and transitions to `'unauthenticated'`.
   - `useFinanceStore.ts` (B3, I-1, I4):
     - Export `INITIAL_FINANCE_STATE` containing every data field (`transacciones`, `periodos`, `periodo`, `resumen`, `comparativa`, `categorias`, `balance`, `categoriaFrecuencia`, `isLoading`, `error`).
     - Add `reset(): void` calling `set(INITIAL_FINANCE_STATE)`.
     - Guard **every** post-await `set()` (including `fetchDatos()` both try AND catch paths, `fetchComparativa()`, and async mutations) with `epochBefore = getAuthEpoch()` — if `getAuthEpoch() !== epochBefore` when awaits finish, discard the stale response/error instead of calling `set()` AND skip any chained `await get().fetchDatos()` call inside mutations so a logged-out session never fires unauthenticated requests (B3, I-1).

5. **Auth UI, `Stack.Protected` Route Guard & Mobile+Web Helpers (`app/_layout.tsx`, `app/index.tsx`, `app/(auth)/*`, `app/(tabs)/configuracion.tsx`, `app/(tabs)/resumen.tsx`, `src/utils/platform.ts`) (I5, I6, M4):**
   - `app/(auth)/_layout.tsx`, `app/(auth)/login.tsx`, `app/(auth)/register.tsx`:
     - Responsive centered card (`max-w-md w-full self-center`) in AMOLED dark theme, Zod validation (`email`, `password` 8–128 chars, `nombre` 1–100 chars), inline validation errors, API error banner (`401`/`403`/`409`/`429`), optional collapsible `claim_token` input on Register.
   - **Root Auth Gate (`app/_layout.tsx` & `app/index.tsx`) (I5, I-2, M-2, M-3):**
     - Calls `hydrate()` once on mount; while `status === 'hydrating'` or `status === 'offline'`, `RootLayout` returns the AMOLED loading view or offline retry view directly and does **not** mount `<Stack>` (avoiding `<Redirect>` into guarded-off routes). The offline view offers "Reintentar" (`hydrate()`) and "Ir a iniciar sesión" (calls `logout()` to clear stored tokens, bump `authEpoch`, and transition to `'unauthenticated'` — M-2).
     - `app/index.tsx` renders `<Redirect href={status === 'authenticated' ? '/(tabs)' : '/(auth)/login'} />` so the root entry route always resolves deterministically to `/(tabs)` when authenticated or `/(auth)/login` when unauthenticated (I-2).
     - Uses Expo Router 6 **`Stack.Protected`**:
       - `<Stack.Protected guard={status === 'authenticated'}>` wraps `(tabs)`, `agregar-transaccion`, and `editar-transaccion` (newly declared in root `Stack`, validating route params cleanly).
       - `<Stack.Protected guard={status === 'unauthenticated'}>` wraps `(auth)`.
     - Prevents unauthenticated flash on Web and gates all deep links (`appfinanzas://...` or direct web URLs like `/agregar-transaccion`) behind auth (`pack-mobile-rn` #3). Note: cold-start deep links redirect to `/(tabs)` after login (accepted behavior — M-3).
   - **Mobile+Web Platform Helpers (`src/utils/platform.ts`) (I6, M4):**
     - `confirmAction(title, message, confirmLabel, onConfirm)`: `window.confirm` on Web (`Platform.OS === 'web'`), `Alert.alert` on Native.
     - `notifyMessage(title, message)`: `window.alert` on Web, `Alert.alert` on Native.
     - `exportXlsxBase64(base64Data, filename)`:
       - On Web: decodes base64 via `atob` into `Uint8Array`, creates `Blob` with MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, triggers `<a download={filename}>` click, removes anchor from DOM, and calls `URL.revokeObjectURL`. Never touches `FileSystem.documentDirectory` (null on web — M4).
       - On Native: writes to `FileSystem.documentDirectory` and shares via `expo-sharing`.
   - Update `app/(tabs)/configuracion.tsx` (real `user.nombre`, `user.email`, initial avatar, wired `logout` + `logoutAll` via `confirmAction`) and `app/(tabs)/resumen.tsx` (uses `exportXlsxBase64` + `notifyMessage`).

### Out of Scope
- Biometric lock (`expo-local-authentication`) and Privacy Mode (hide/blur balances) — scheduled for **P1.3**.
- Migrating legacy `Alert.alert` calls on non-auth/non-export screens (`agregar-transaccion.tsx`, `editar-transaccion.tsx`, `transacciones.tsx`, `(tabs)/index.tsx`) — tracked for dedicated Web UI polish (I6).
- Skia/CanvasKit (`LoadSkiaWeb`) runtime setup for `victory-native` charts on Web — tracked for dedicated Web UI polish (P1.2 guarantees `expo export --platform web` succeeds and auth/config/export work on Web — I7).
- Password reset / email delivery.
- Executing `eas env:create`, `git push`, or publishing EAS/web deployments — strictly human-authorized.

## 2. Acceptance Criteria

- **S1 — `.env` Hygiene, `expo-secure-store` & Dual-Platform Build/CI (B1, B2, M1, M2):**
  - `git ls-files '.env*'` outputs **only** `.env.example`; `git check-ignore .env.development .env.production` exits `0` for both.
  - `package.json` includes `expo-secure-store` (installed via `npx expo install`) and `app.json` `plugins` includes `"expo-secure-store"`.
  - `make build` runs a single `expo export --platform android --platform web --output-dir .expo/dry-run` (cleaning only before) and leaves both Android `*.hbc` and Web `index.html` + `_expo/static/js/web/*.js` in `.expo/dry-run`; `.github/workflows/ci.yml` verifies both.

- **S2 — Platform-Split Token Storage & Keystore Failure Safety (BL-1, I-3, I9, M3):**
  - Native (`refreshStore.ts`, tested under default `jest-expo` with explicit `jest.mock('expo-secure-store')`): `setRefreshToken`, `getRefreshToken`, `clearTokens` delegate strictly to `expo-secure-store` (`misfinanzas_refresh_token`); `getItemAsync` rejection returns `null` + calls best-effort `deleteItemAsync`; `access_token` is never written to `SecureStore`.
  - Web (`refreshStore.web.ts`, imported directly in `tests/refreshStore.web.test.ts` with `@jest-environment jsdom` — I-3): delegates strictly to `window.sessionStorage` (never `localStorage`), never writes `access_token` to `sessionStorage`, and falls back to memory if `sessionStorage` throws.

- **S3 — Authenticated API Client, Single-Flight `401` Refresh & `authEpoch` Race Guard (B3, I1, I2, M5):**
  - 3 concurrent protected calls receiving `401` trigger **exactly one** `POST /auth/refresh`, persist rotated `refresh_token`, retry all 3 with the new Bearer token, and resolve `200`; zero requests include `'ngrok-skip-browser-warning'` (tested with both regular and `ngrok` URLs).
  - If a request returns `401` with a stale `access_token` after a refresh already completed, it retries with the new token without firing a second `/auth/refresh`.
  - If `bumpAuthEpoch()` (logout) occurs while `/auth/refresh` is in flight, the resolved rotated tokens are **discarded** (never saved to storage/memory).
  - `/auth/refresh` returning `400`/`401`/`403` clears tokens and fires `onUnauthorized` once; returning `429`/`5xx`/`NetworkError` preserves the stored refresh token and does NOT fire `onUnauthorized`; a retried request still returning `401` fires `onUnauthorized` once without looping.
  - `exportarPeriodoExcel` uses `authorizedFetch` (sends Bearer token and retries once on `401`).

- **S4 — Auth Store Lifecycle, Offline State & Zero Cross-User State Leakage (B3, I3, I4):**
  - Double-called `hydrate()` (StrictMode) triggers only one `/auth/refresh`; success → `'authenticated'` + `user`; `401` → clears tokens + resets `useFinanceStore` + `'unauthenticated'`; `NetworkError`/`5xx` → preserves token + `'offline'`.
  - `logout()`, `logoutAll()`, and mid-session `401` expiry all `clearTokens()`, reset `useFinanceStore` to deep-equal `INITIAL_FINANCE_STATE` (including `isLoading`, `balance`, `categoriaFrecuencia`, `comparativa`), and transition to `'unauthenticated'`.
  - In-flight `fetchDatos()` (both success and catch paths), `fetchComparativa()`, and chained `fetchDatos()` after an async mutation resolving after `logout()` are discarded/skipped (`authEpoch` mismatch) and do NOT overwrite the reset store or fire unauthenticated follow-up requests (I-1).

- **S5 — Auth Screens, `Stack.Protected` Guard & Mobile+Web Helpers (I5, I-2, I-3, I6, M4):**
  - `LoginScreen` and `RegisterScreen` validate inputs with Zod inline (no API call on invalid input), call `login`/`register` on valid input, and display API error banners (`401`/`403`/`409`/`429`).
  - `app/index.tsx` redirects to `/(tabs)` when `authenticated` and `/(auth)/login` when `unauthenticated`; `RootLayout` renders loading UI for `hydrating`, offline retry UI (with `logout()` on "Ir a iniciar sesión") for `offline`, and uses `Stack.Protected` so unauthenticated access to `(tabs)`, `/agregar-transaccion`, or `/editar-transaccion` is gated to `/(auth)/login` and authenticated access to `/(auth)/*` is gated to `/(tabs)`.
  - `tests/platform.test.ts` (Native: `Alert.alert`, `FileSystem` + `Sharing`) and `tests/platform.web.test.ts` (`@jest-environment jsdom` with `Platform.OS = 'web'`: `window.confirm`, `window.alert`, `Blob` XLSX MIME + `<a download>` + cleanup + `URL.revokeObjectURL`) verify both platform paths.

- **S6 — Full Quality Gate & Security Hygiene Passes (I-4, M7):**
  - `grep -rn "dangerouslySetInnerHTML" app/ src/` returns `0` matches.
  - `make fmt && make lint && make test && make scan && make build` all exit `0` with zero lint errors, total `oxlint` warnings `<= 6` baseline (4 in `app/(tabs)/_layout.tsx`, 2 in `app/_layout.tsx`), no new warning in any touched file, and both Android + Web dry-run bundles verified.

## 3. Risks, Mitigations & Rollout Notes

- **EAS cloud builds after untracking `.env.production` (B2):** Before running `eas build`, a human must run `eas env:create --name EXPO_PUBLIC_API_URL --value <prod-url> --environment production` (Ask First). Rollback: re-add `EXPO_PUBLIC_API_URL` via `eas env:update` or revert commits via `git revert`.
- **Web `sessionStorage` XSS tradeoff:** Documented in ADR-0001; mitigated by in-memory-only `access_token`, zero `dangerouslySetInnerHTML` (verified in S6), `finance-api` `ALLOWED_ORIGINS`, and refresh-token rotation + reuse detection.
- **CORS coordination for Web:** Add the exact Web origin (`http://localhost:8081` in dev; production web domain in prod) to `finance-api`'s `ALLOWED_ORIGINS` before testing/deploying Web.
- **Commit line budget (I8):** Generated `package-lock.json` is excluded from the `<= 400` authored changed lines limit; all authored code/test slices are split to stay strictly `<= 400` lines each.
