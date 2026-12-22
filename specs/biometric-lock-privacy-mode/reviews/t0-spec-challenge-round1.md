## Verdict: `NOT READY FOR APPROVAL`

5 **Blocking**, 6 **Important**, and 3 **Minor** findings must be addressed before setting `Status: Approved`.

---

### Blocking

1. **B1 — Cold-start fail-open flash race between `useAuthStore.hydrate()` and `useSecurityStore.hydratePreferences()`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L21-L52), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L74), [app/_layout.tsx](app/_layout.tsx#L27-L89), [0002-biometric-lock-privacy-mode.md](docs/adr/0002-biometric-lock-privacy-mode.md#L15)
   - **Issue:** `useSecurityStore` (§1.4) has no `preferencesHydrated` state and leaves initial `isLocked` unspecified, while `RootLayout` mounts `<Stack>` as soon as `status !== 'hydrating' && status !== 'offline'`. If `useAuthStore.hydrate()` resolves `'authenticated'` before `hydratePreferences()` finishes reading `expo-secure-store` (or if `hydratePreferences()` runs after `authenticated`, as D3 implies), `<Stack>` renders unlocked balances for at least one frame (fail-open flash).
   - **Fix:** Add `preferencesHydrated: boolean` (initial `false`) to `useSecurityStore`; call `hydratePreferences()` in parallel with `useAuthStore.hydrate()` on cold start; keep `<Stack>` gated/covered on native whenever `status === 'authenticated' && !preferencesHydrated`; set `isLocked: biometricLockEnabled` and `preferencesHydrated: true` atomically in one Zustand `set()`. Extend **S4** to assert no protected content is visible unlocked while `hydratePreferences()` is still pending after `status === 'authenticated'`.

2. **B2 — Incomplete session-scoping across `useAuthStore` paths violates D7 (cross-user lockout risk)**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L25), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L52), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L77), [useAuthStore.ts](src/store/useAuthStore.ts#L52-L146)
   - **Issue:** Spec §1.5 & S7 only wire `resetSessionScoped()` into `logout()`, `logoutAll()`, and `handleSessionExpired()`. In [useAuthStore.ts](src/store/useAuthStore.ts#L71-L146), three other session boundaries bypass all three:
     - `hydrate()` when `!storedRefresh` (L73–78) — e.g., refresh token cleared externally while `misfinanzas_biometric_lock` remains `'1'`.
     - `hydrate()` when `isAuthRejection(err)` (L93–99) — e.g., `api.getMe()` returning `400`/`403` without invoking `notifySessionExpired()`.
     - `login()` / `register()` (L116–146) — if `biometricLockEnabled` / `isLocked` remained `true` from cold-start hydration of a prior session, the newly logged-in user is immediately locked behind the previous user's lock (violating D7).
     Also, `handleSessionExpired()` (L52) is synchronous while `SecureStore.deleteItemAsync` is async; `resetSessionScoped()` does not specify synchronous in-memory reset before async deletion.
   - **Fix:** Specify `resetSessionScoped(): Promise<void>` to clear `biometricLockEnabled: false`, `isLocked: false`, `backgroundedAt: null`, and `isPrompting: false` **synchronously** first, then perform best-effort async deletion of `misfinanzas_biometric_lock`. Wire it into `logout()`, `logoutAll()`, `handleSessionExpired()`, `hydrate()` (`!storedRefresh` & `isAuthRejection`), and `login()`/`register()`. Extend **S7** to cover `hydrate()` auth rejection and fresh `login()`.

3. **B3 — Contradiction between `getBiometricAvailability()` (§1.3) and `Configuración` enrollment hint (§1.7), plus missing `biometrics` / native settings ACs**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L39-L41), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L60), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L72-L78)
   - **Issue:** §1.3 defines `getBiometricAvailability()` as `{ available: boolean }` (`hasHardwareAsync() && isEnrolledAsync()`), which cannot distinguish "no hardware" (hide switch) from "hardware exists, nothing enrolled" (show disabled hint) as required by §1.7. Additionally, no `S#` criterion tests `biometrics.ts` (`disableDeviceFallback: false`, `cancelLabel: 'Cancelar'`, thrown error → `false`) or any native `Configuración` UI state.
   - **Fix:** Change `getBiometricAvailability()` to return `{ hasHardware: boolean; isEnrolled: boolean; available: boolean }` (all `false` on Web). Add explicit falsifiable criteria in S2/S8 (or a dedicated `S#`) for `biometrics{,.web}.ts` and all three native `Configuración` states (enrolled switch, hardware-without-enrollment disabled hint, no-hardware hidden) plus `Modo privacidad` on Native and Web.

4. **B4 — Privacy Mode sign leakage in `TransaccionItem` renders `-$ ••••••`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L54-L56), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L79), [TransaccionItem.tsx](src/components/ui/TransaccionItem.tsx#L64-L67)
   - **Issue:** [TransaccionItem.tsx](src/components/ui/TransaccionItem.tsx#L65-L66) prepends `{transaccion.tipo === 'gasto' ? '-' : ''}` **outside** `formatMoney()`. Routing only `formatMoney()` through the masking primitive renders `-$ ••••••`, violating §1.6 ("independent of amount magnitude and sign") and S9 ("each shows `'$ ••••••'`").
   - **Fix:** Support an optional sign/prefix in the masking primitive (suppressed when `privacyMode === true`) and migrate `TransaccionItem.tsx:65-66` into it. Add a `gasto` test case in **S9** explicitly asserting `'$ ••••••'` with no leading `'-'`.

5. **B5 — Overlay leaves Android hardware Back button, pointer/keyboard focus, and open keyboard unblocked while locked**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L48-L51), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L74), [agregar-transaccion.tsx](app/agregar-transaccion.tsx#L182)
   - **Issue:** Keeping `<Stack>` mounted behind an overlay with only `accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"` leaves three leakage/interaction bugs:
     - Android hardware Back button / gesture navigates inside the locked `Stack` (or exits the app) without a `BackHandler` consumer.
     - Without `pointerEvents="none"` on the underlying wrapper and explicit `zIndex` + Android `elevation` on `AppLockOverlay`, touches or elevated children can bleed through.
     - Focused inputs (e.g., [agregar-transaccion.tsx](app/agregar-transaccion.tsx#L182) `autoFocus`) can leave the software keyboard open over `AppLockOverlay` unless `Keyboard.dismiss()` runs on lock.
   - **Fix:** Require in §1.5 and **S4**: `pointerEvents={isLocked ? 'none' : 'auto'}` on the underlying wrapper, `StyleSheet.absoluteFill` + `zIndex` + `elevation` on `AppLockOverlay`, `BackHandler.addEventListener('hardwareBackPress', () => true)` while locked, and `Keyboard.dismiss()` on lock transition. Assert `pointerEvents="none"` and `BackHandler` consumption in S4.

---

### Important

1. **I1 — `AppState` grace logic gaps & untested `app-switcher-cover`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L43-L51), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L76), [tasks.md](specs/biometric-lock-privacy-mode/tasks.md#L22-L25)
   - **Issue:** (a) §1.5/S6 never specify clearing `backgroundedAt` back to `null` on `'active'`; returning within 30 s and later triggering iOS `inactive → active` (Control Center / Notification Center / Face ID sheet) at `t >= 30 s` causes a false lock. (b) Backwards wall-clock skew (`now < backgroundedAt`) yields `< 30_000` and fails open. (c) Repeated `'background'` events must not overwrite an existing `backgroundedAt`. (d) `testID="app-switcher-cover"` has no state field in §1.4, no `status === 'authenticated' && !isPrompting` guard (iOS Face ID prompt emits `'inactive'`), and **zero** test coverage in S1–S10.
   - **Fix:** Define exact `onAppStateChange(next, now)` rules in §1.4/§1.5 (record `backgroundedAt` only when `null` & authenticated & lock enabled; on `'active'` lock if `backgroundedAt !== null && (now < backgroundedAt || now - backgroundedAt >= LOCK_GRACE_MS)` and always reset `backgroundedAt = null`; show `app-switcher-cover` only on native when `status === 'authenticated' && biometricLockEnabled && !isLocked && !isPrompting && (appState === 'inactive' || appState === 'background')`). Add S6 assertions for all four cases.

2. **I2 — `SecureStore.getItemAsync` failure on `misfinanzas_biometric_lock` is fail-open and contradicts ADR 0002; write-failure handling unspecified**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L35), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L72), [0002-biometric-lock-privacy-mode.md](docs/adr/0002-biometric-lock-privacy-mode.md#L15), [refreshStore.ts](src/services/refreshStore.ts#L5-L20)
   - **Issue:** In [refreshStore.ts](src/services/refreshStore.ts#L5-L16), read error → `null` is **fail-closed** (logs out). For `misfinanzas_biometric_lock`, read error → `false` + delete is **fail-open** (unlocks and wipes the lock preference), contradicting ADR 0002 Decision #3 ("Fail-closed"). Also, S2 never tests `setBiometricLockEnabled(false)` (delete vs `'0'`), native `privacyMode` persistence, or `localStorage.getItem`/`removeItem` throwing; and §1.4 omits write-error handling if `SecureStore.setItemAsync` rejects during `enableBiometricLock()`.
   - **Fix:** Either fail-closed on `misfinanzas_biometric_lock` read error (or explicitly document and justify the accepted local-gate tradeoff in ADR 0002 Decision #3 so spec and ADR agree). Specify `setBiometricLockEnabled(false)` deletes the key, handle `setItemAsync`/`deleteItemAsync` rejections without leaving store state diverged, and expand **S2** to cover `false` deletion, native `privacyMode` round-trip, and all three `Storage.prototype` methods throwing on Web (matching [refreshStore.web.test.ts](tests/refreshStore.web.test.ts#L31-L40)).

3. **I3 — S1 verification flaws (`faceIDPermission` unchecked, `grep -c` exit-code trap) & T1 vacuous Web-bundle gate / deferred `make scan`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L31), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L71), [tasks.md](specs/biometric-lock-privacy-mode/tasks.md#L12-L35)
   - **Issue:** (a) S1's `node -e` check passes even if `faceIDPermission` is omitted from the plugin tuple. (b) `grep -c` exits `1` when count is `0` (breaking `&&` / `set -e`), prints per-file lines across multiple JS chunks, and omits checking `ExpoSecureStore` isolation for `preferencesStore.web.ts`. (c) Running the Web-bundle grep in **T1** is vacuously `0` because nothing in `app/` imports `biometrics` or `preferencesStore` yet; and `make scan` is deferred to **T5** even though **T1** is the only slice modifying `package.json`/`package-lock.json`.
   - **Fix:** Assert the plugin tuple contains a non-empty `faceIDPermission` string in S1; replace `grep -c` with `! grep -qE "ExpoLocalAuthentication|ExpoSecureStore" .expo/dry-run/_expo/static/js/web/*.js`; add `make scan` to **T1**; and run `make build` + the Web-bundle isolation grep in **T3** and **T5** once routes import the adapters.

4. **I4 — Missing runtime `Platform.OS !== 'web'` defense-in-depth in `useSecurityStore` and `RootLayout`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L43-L52), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L78)
   - **Issue:** Only §1.7 (`Configuración`) specifies `Platform.OS !== 'web'`. Because `jest-expo` resolves `.ts` (not `.web.ts`) by default even when a test sets `Platform.OS = 'web'`, relying solely on `.web.ts` without runtime `Platform.OS !== 'web'` guards in `useSecurityStore` and `RootLayout` will break **S8** in Jest ("even if storage were tampered to `'1'`") and removes defense-in-depth.
   - **Fix:** Add `Platform.OS !== 'web'` guards to `useSecurityStore` (`hydratePreferences`, `enableBiometricLock`, `lock`, `onAppStateChange`) and `RootLayout` (lock overlay, `AppState` listener, `app-switcher-cover`).

5. **I5 — Privacy toggle placement (`Inicio` vs `Estadísticas`), undecided primitive, and `formatArgentineNumber` grep gap**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L54-L58), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L79), [app/(tabs)/index.tsx](app/(tabs)/index.tsx#L28-L60), [app/(tabs)/resumen.tsx](app/(tabs)/resumen.tsx#L191-L216), [editar-transaccion.tsx](app/editar-transaccion.tsx#L79)
   - **Issue:** (a) §1.6 puts `privacy-toggle` only in `app/(tabs)/resumen.tsx` (Tab 3 `Estadísticas`, whose header already holds `"Análisis de Rendimiento"` + `"Excel"`), leaving the landing screen `app/(tabs)/index.tsx` (`Inicio`, showing `Saldo Total`, `Ingresos`, `Egresos`, `Ahorros`) without a quick hide toggle. (b) §1.6 leaves `MoneyText` vs `useMoneyFormatter` undecided. (c) S9 only greps `formatMoney(` and misses `formatArgentineNumber(` (used in [editar-transaccion.tsx](app/editar-transaccion.tsx#L79)). (d) Rendering `Resumen` in S9 requires mocking `victory-native` (Skia) and `api.getAhorros`/`api.getResumen` in T4 tests.
   - **Fix:** Pick one masking API upfront (e.g., `useMoneyFormatter()` + `<MoneyText>`), place `privacy-toggle` on `app/(tabs)/index.tsx` (and optionally `resumen.tsx`), update S9's grep to `grep -rnE "formatMoney\(|formatArgentineNumber\(" app src/components` with `app/editar-transaccion.tsx` as the documented exception, and note the `victory-native` mock in T4.

6. **I6 — Existing P1.2 tests (`auth-guard`, `useAuthStore`) transitively import `expo-local-authentication` and set `authenticated` without `useSecurityStore` reset**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L80), [auth-guard.test.tsx](tests/auth-guard.test.tsx#L49-L116), [useAuthStore.test.ts](tests/useAuthStore.test.ts#L12-L23)
   - **Issue:** Neither suite currently mocks `expo-local-authentication` (both explicitly mock `expo-secure-store`), and [auth-guard.test.tsx](tests/auth-guard.test.tsx#L110) directly sets `status: 'authenticated'` without hydrating/resetting `useSecurityStore`. Under B1's fail-closed hydration gate, S10's "pass unchanged except for additive `resetSessionScoped` assertions" may be violated unless accounted for.
   - **Fix:** Clarify in S10 whether additive `jest.mock('expo-local-authentication')` / `useSecurityStore` cleanup is allowed in `auth-guard.test.tsx` and `useAuthStore.test.ts`, and verify `auth-guard.test.tsx` resolves `preferencesHydrated` cleanly when `SecureStore.getItemAsync` resolves `null`.

---

### Minor

1. **M1 — `handoff.md` governance sections & ADR 0002 status transition**
   - **Ref:** [handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L18-L19), [tasks.md](specs/biometric-lock-privacy-mode/tasks.md#L32-L35), [0002-biometric-lock-privacy-mode.md](docs/adr/0002-biometric-lock-privacy-mode.md#L3), [GEMINI.md](GEMINI.md)
   - **Fix:** Rename `## Delegation Log` → `## Delegation Sessions` and add `## Prompt Versions` in `handoff.md` per `GEMINI.md`; include updating ADR 0002 `Status: Proposed` → `Accepted` in T0/T5.

2. **M2 — Missing minor state/UX invariants (`enableBiometricLock`, `disableBiometricLock`, post-failure retry, denial feedback, no circular import)**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L44-L60), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L73-L75), [SKILL.md](.agents/skills/pack-mobile-rn/SKILL.md#L10)
   - **Fix:** Specify in §1.4/§1.7/S3/S5: (a) `enableBiometricLock()` leaves `isLocked === false` on success; (b) `disableBiometricLock()` clears state + storage (tested); (c) `unlock()` releases `isPrompting` in `finally` so a retry after cancel works (tested); (d) show denial/Settings guidance if Face ID permission is denied during opt-in (`pack-mobile-rn` #2); (e) forbid importing `useAuthStore` inside `useSecurityStore` (avoid circular import).

3. **M3 — Masked `MoneyText` a11y label, `oxlint` zero-new-warnings check, and iOS `bundleIdentifier`**
   - **Ref:** [spec.md](specs/biometric-lock-privacy-mode/spec.md#L55), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L80-L88), [app.json](app.json#L16-L18)
   - **Fix:** Set `accessibilityLabel="Monto oculto"` on masked amounts; carry forward P1.2's "zero new `oxlint` warnings in touched files" in S10; note in §4 that `app.json` lacks `ios.bundleIdentifier` if an iOS dev build is attempted.

---

### Slice Sizing & Unverified Claims

- **Slice sizing (`tasks.md` T1–T5):** All 5 implementation slices are appropriately bounded (~180–350 authored lines each, within the `<= 400` authored changed lines limit excluding `package-lock.json`); only the T1/T3/T5 verification gates need adjustment (I3).
- **Unverified (shell denied in headless mode):**
  - Exact Expo SDK 54 (`~54.0.34`) pinned version of `expo-local-authentication`, its `faceIDPermission` config plugin schema, and whether adding it introduces any unlisted high/critical SCA advisories under `make scan`.
  - Git branch/base-commit claim (`feat/biometric-lock-privacy-mode` from `main @ ae558a8`) in [handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L6).
  - Current `make fmt && make lint && make test && make scan && make build` baseline and whether `jest-expo` auto-mocks `expo-local-authentication` without explicit `jest.mock`.
