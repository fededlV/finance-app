# Spec: Biometric App Lock (Mobile) & Privacy Mode (Mobile + Web) (`finance-app`)

- **Change:** `biometric-lock-privacy-mode` (P1.3)
- **Status:** Approved
- **Risk Tier:** Tier 3 (Critical — adds an authentication gate (`expo-local-authentication`), persists security preferences via `expo-secure-store`, modifies `app/_layout.tsx` session gating, `app.json` native permissions (`NSFaceIDUsageDescription`), and `package.json`, matching `AGENTS.md` High-Risk Surfaces and `pack-mobile-rn` rules)
- **Date:** `2026-12-14` (revised `2026-12-16` after T0 Rounds 1 and 2)
- **Depends on:** P1.2 `auth-client-mobile-web` (merged in PR #5/#6)
- **ADR:** [docs/adr/0002-biometric-lock-privacy-mode.md](../../docs/adr/0002-biometric-lock-privacy-mode.md)

## 1. Goal & Scope

Add a **local, opt-in biometric app lock** on iOS/Android that re-gates an already authenticated session on cold start and on resume from background, and a **Privacy Mode** on all platforms (iOS/Android/Web) that masks every monetary amount displayed in the UI. Neither feature changes server-side auth, tokens, or the P1.2 refresh flow.

### Product Decisions (human-confirmed)

- **D1 — Mobile-only lock (`2026-12-14`):** The lock exists only on iOS/Android. Web keeps relying on the P1.2 `sessionStorage` refresh token. No PIN fallback is introduced by the app.
- **D8 — Fixed 30 s grace (`2026-12-16`):** `LOCK_GRACE_MS = 30_000`, not user-configurable in this phase.
- **D9 — Charts in scope (`2026-12-16`):** Charts must not show numeric amounts while Privacy Mode is on.
- **D10 — Screenshot blocking deferred (`2026-12-16`):** `expo-screen-capture` / Android `FLAG_SECURE` is a follow-up; the residual risk is recorded in ADR 0002.

### Defaults Proposed for Approval (human may override before `Status: Approved`)

- **D2 — Opt-in, default OFF.** Enabled from `Configuración` only after one successful prompt. Disabling does not prompt again (the session is already unlocked).
- **D3 — Lock triggers:** (a) cold start with the preference enabled; (b) return to `active` after `>= LOCK_GRACE_MS` in background.
- **D4 — Device credential fallback allowed:** `disableDeviceFallback: false`.
- **D5 — Escape hatch:** The lock screen offers `Cerrar sesión`, which runs `useAuthStore.logout()`.
- **D6 — Privacy Mode default OFF**, persisted per device, survives logout.
- **D7 — Lock preference is session-scoped:** every session boundary clears it, so the next user starts with the lock OFF.

### In Scope

1. **Dependency & Native Config (`package.json`, `app.json`):**
   - `npx expo install expo-local-authentication` (SDK 54 `bundledNativeModules` pin: `~17.0.8`).
   - Add `["expo-local-authentication", { "faceIDPermission": "Permití que Finance use Face ID para desbloquear la app." }]` to `app.json` `plugins` (sets iOS `NSFaceIDUsageDescription`; Android `USE_BIOMETRIC` / `USE_FINGERPRINT` come from the plugin and library manifest).

2. **Preference Storage (`src/services/preferencesStore.ts`, `src/services/preferencesStore.web.ts`):**
   - API: `getBiometricLockEnabled(): Promise<boolean>`, `setBiometricLockEnabled(enabled): Promise<void>`, `getPrivacyMode(): Promise<boolean>`, `setPrivacyMode(enabled): Promise<void>`.
   - Native: `expo-secure-store` keys `misfinanzas_biometric_lock` and `misfinanzas_privacy_mode`. `true` writes `'1'`; `false` deletes the key. A read returns `true` only for `'1'`.
   - **Native read failure is fail-closed:** if `getItemAsync` rejects, both getters resolve `true` and do **not** delete the key. (If the Keystore itself is broken, the P1.2 refresh-token read also fails, the session ends, and §1.5 clears the lock.)
   - Native write and delete failures reject; the store (§1.4) decides how to recover.
   - Web: only `window.localStorage` key `misfinanzas_privacy_mode` (non-secret UI preference). `getItem` / `setItem` / `removeItem` failures fall back to an in-memory value and never reject. `getBiometricLockEnabled()` always resolves `false`; `setBiometricLockEnabled()` is a no-op.

3. **Biometric Adapter (`src/services/biometrics.ts`, `src/services/biometrics.web.ts`):**
   - `getBiometricAvailability(): Promise<{ hasHardware: boolean; isEnrolled: boolean; available: boolean }>`, with `available = hasHardware && isEnrolled`. A thrown error resolves all `false`.
   - `promptBiometric(reason): Promise<boolean>` wraps `authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancelar', disableDeviceFallback: false })`. It returns `true` only for `result.success === true`; any other result or thrown error resolves `false`.
   - Web: availability all `false`; `promptBiometric` resolves `false`; the module never imports `expo-local-authentication`.

4. **Security Store (`src/store/useSecurityStore.ts`, Zustand):**
   - State: `preferencesHydrated: boolean` (initial `false`), `biometricLockEnabled: boolean`, `isLocked: boolean`, `privacyMode: boolean`, `backgroundedAt: number | null`, `isPrompting: boolean`, `appState: AppStateStatus` (initial `'active'`).
   - **Dependency direction:** `useAuthStore` imports `useSecurityStore`; the reverse import is forbidden (no cycle).
   - **Web guard:** `hydratePreferences` (lock part), `enableBiometricLock`, `unlock`, and `onAppStateChange` check `Platform.OS === 'web'` at call time and never set `biometricLockEnabled` or `isLocked` to `true` on Web, regardless of which platform file the bundler or Jest resolved.
   - `hydratePreferences()`: single-flight, never rejects. Reads both preferences, then applies `biometricLockEnabled`, `isLocked` (= `biometricLockEnabled`), `privacyMode`, and `preferencesHydrated: true` in **one** `set()`.
   - **Session generation:** a module-level counter incremented by `resetSessionScoped()`. `hydratePreferences`, `enableBiometricLock`, and `unlock` capture it before awaiting. If it changed, `hydratePreferences` applies the lock as `false` (privacy still applies), `unlock` changes nothing, and `enableBiometricLock` does not enable the lock and deletes any key it wrote.
   - **Serialized writes:** lock-preference writes run through one promise chain, and privacy writes through another, so the last requested value is the one stored.
   - `enableBiometricLock(): Promise<'enabled' | 'denied' | 'error'>`: prompts first; on success persists, then sets `biometricLockEnabled: true` with `isLocked: false`. Prompt failure → `'denied'`, nothing written. Write failure → `'error'`, state stays `false`, best-effort delete. Single-flight: concurrent calls share one prompt. A call aborted by a generation change returns `'denied'`.
   - `disableBiometricLock(): Promise<'disabled' | 'error'>`: deletes the key, then sets `biometricLockEnabled: false, isLocked: false`. Delete failure → `'error'`, state stays enabled (state and storage never diverge).
   - `unlock(): Promise<boolean>`: single-flight; sets `isPrompting: true`, releases it in `finally`, sets `isLocked: false` only on success. A retry after cancel triggers a new prompt.
   - `togglePrivacyMode()`: updates state synchronously, then persists best-effort; a write failure keeps the in-memory value for the current run.
   - `resetSessionScoped(): Promise<void>`: **synchronously** increments the generation and sets `biometricLockEnabled: false, isLocked: false, backgroundedAt: null, isPrompting: false`, then deletes the lock key best-effort. Never rejects; keeps `privacyMode` and `preferencesHydrated`.
   - `onAppStateChange(next, now)`, applied in a single `set()` that also stores `appState: next`:
     - `background`: if `biometricLockEnabled && !isLocked && !isPrompting && backgroundedAt === null`, set `backgroundedAt = now`. Repeated events do not overwrite it. Ignoring it while prompting is required because the Android device-credential screen can send the app to background.
     - `active`: if `biometricLockEnabled && backgroundedAt !== null && (now < backgroundedAt || now - backgroundedAt >= LOCK_GRACE_MS)`, set `isLocked: true`. Always reset `backgroundedAt = null`.
     - `inactive`: only stores `appState`.

5. **Session Boundaries (`src/store/useAuthStore.ts`):** call `resetSessionScoped()` in every path that ends or replaces a session. Call it, then run the `set()` that changes `status` in the same synchronous turn, with **no `await` in between**; await the returned promise only afterwards. Otherwise the overlay would drop while `status` is still `authenticated`:
   - `logout()`, `logoutAll()`, `handleSessionExpired()`;
   - `hydrate()` when there is no stored refresh token, and when `isAuthRejection(err)`; both only after the existing epoch check passes;
   - `login()` and `register()` after the API call succeeds.
   - `hydrate()` ending in `offline` does **not** reset: the lock must still apply after a successful retry.

6. **Lock Gate (`app/_layout.tsx`, `src/components/features/AppLockOverlay.tsx`):**
   - `RootLayout` starts `hydratePreferences()` and `hydrate()` in parallel on mount.
   - **No unlocked flash:** while `status === 'authenticated' && !preferencesHydrated`, render the existing `auth-hydrating-view` instead of `Stack` (all platforms, so Web amounts do not flash before Privacy Mode loads either).
   - Let `locked = Platform.OS !== 'web' && status === 'authenticated' && isLocked`. The `Stack` stays mounted inside a wrapper (`testID="app-content"`, `flex: 1`) with `pointerEvents={locked ? 'none' : 'auto'}`, `accessibilityElementsHidden={locked}`, and `importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}`.
   - When `locked`, render `AppLockOverlay` as a later sibling: `StyleSheet.absoluteFill`, opaque background, `zIndex` and Android `elevation`, `accessibilityViewIsModal`. While mounted, it consumes `hardwareBackPress` (handler returns `true`, removed on unmount) and calls `Keyboard.dismiss()` on mount.
   - Overlay content: app name, `Desbloquear` (`testID="lock-unlock-button"`), `Cerrar sesión` (`testID="lock-logout-button"`). It prompts automatically once per mount and never auto-retries after a cancel or failure.
   - One native-only `AppState` listener calls `onAppStateChange(next, Date.now())` and is removed on unmount.
   - **App-switcher cover** (`testID="app-switcher-cover"`, opaque, no amounts, `StyleSheet.absoluteFill` with `zIndex` and Android `elevation`): rendered only when `Platform.OS !== 'web' && status === 'authenticated' && biometricLockEnabled && !isLocked && !isPrompting && appState !== 'active'`.
   - **Constraint:** screens must not use React Native `Modal` or `presentation: 'modal'`, because those render above the overlay. None exist today.

7. **Privacy Mode (`src/components/ui/MoneyText.tsx`, consumers):**
   - Single masking API: `<MoneyText cents currency="ARS" negative prefix suffix {...TextProps} />`. Visible: `prefix + (negative ? '-' : '') + formatMoney(cents, currency) + suffix`, rendered as one string. Masked: `prefix + symbol + ' ••••••' + suffix` (`$` or `US$`), with no digits and no `-`, and `accessibilityLabel = prefix + 'Monto oculto' + suffix`.
   - Migrate every display site of `formatMoney`:
     - `SaldoCard` (both variants);
     - `ComparacionMensualCard` (current and `vs … mes ant.`);
     - `TransaccionItem` (the `-` currently rendered outside `formatMoney` becomes `negative`);
     - `app/(tabs)/resumen.tsx`: savings history ARS/USD, and budget `gastado / limite`.
   - **Charts (D9):** `PolarChart` and `CartesianChart` in `resumen.tsx` currently pass no axis or label configuration, so they draw no numbers. They must stay that way; any future numeric label must go through the masking API.
   - Toggle: eye button in the `Inicio` header, `app/(tabs)/index.tsx` (`testID="privacy-toggle"`, `accessibilityLabel` `Ocultar montos` / `Mostrar montos`), and a switch in `Configuración`.
   - **Not masked:** input forms (`agregar-transaccion`, `editar-transaccion`, `InicializarPeriodoForm`), XLSX export, free-text descriptions and notes, and relative indicators (percentages, progress bars, chart proportions, and type colors), which do not show an absolute amount.

8. **Settings UI (`app/(tabs)/configuracion.tsx`):** new `SEGURIDAD` section.
   - `Modo privacidad` switch (`testID="privacy-switch"`): all platforms.
   - `Bloqueo biométrico` (`testID="biometric-lock-switch"`): never on Web. On native:

     | State | UI |
     | :--- | :--- |
     | `available` or lock already enabled | Enabled switch |
     | `hasHardware && !isEnrolled` | Disabled switch + hint `Configurá una huella o rostro en los ajustes del dispositivo.` |
     | `!hasHardware` on iOS | Disabled switch + hint `Face ID no está disponible o el permiso fue denegado. Revisalo en Ajustes.` (iOS reports a denied Face ID permission as missing hardware) |
     | `!hasHardware` on Android | Not rendered |

   - Availability starts as `null`; until the first read resolves, the row is omitted unless the lock is already enabled. It is re-read when the screen gains focus and after every `enableBiometricLock()` call that does not return `'enabled'`, so a Face ID denial shows its hint immediately. `'denied'` and `'error'` results leave the switch at its previous value; `'error'` also calls `notifyMessage`.

### Out of Scope

- PIN/password app lock, Web lock, inactivity auto-logout (D1), configurable grace (D8).
- Server-side changes, token lifetime changes, or binding refresh tokens to biometrics (`requireAuthentication` SecureStore keys).
- `expo-screen-capture` / Android `FLAG_SECURE` (D10).

## 2. Acceptance Criteria (`S#`)

- **S1 — Dependency & config:**
  - `node -e "const p=require('./app.json').expo.plugins.find(x=>Array.isArray(x)&&x[0]==='expo-local-authentication');process.exit(p&&typeof p[1]?.faceIDPermission==='string'&&p[1].faceIDPermission.trim()?0:1)"` exits `0`.
  - `package.json` lists `expo-local-authentication` at `~17.0.x`.
  - After `make build`, the **bundle isolation gate** exits `0` in bash:
    ```bash
    js=.expo/dry-run/_expo/static/js
    grep -aqE 'LocalAuthentication\.authenticateAsync' "$js"/android/*.hbc &&
      grep -aq 'misfinanzas_privacy_mode' "$js"/web/*.js &&
      ! grep -aqE 'LocalAuthentication\.authenticateAsync|ExpoSecureStore' "$js"/web/*.js
    ```
    The first two checks are positive controls: they fail if the files are missing or the adapters are not yet imported by a route. `ExpoLocalAuthentication` is deliberately not used as the needle, because the library's own web stub does not contain it and the check would pass even with a leak.
- **S2 — Preference storage:**
  - Native: `setBiometricLockEnabled(true)` calls `setItemAsync('misfinanzas_biometric_lock', '1')` and reads back `true`; `false` calls `deleteItemAsync` and reads back `false`; privacy mode round-trips the same way under its own key. When `getItemAsync` rejects, both getters resolve `true` and `deleteItemAsync` is not called. When `setItemAsync` or `deleteItemAsync` rejects, the setter rejects.
  - Web (jsdom): `getBiometricLockEnabled()` resolves `false` after `setBiometricLockEnabled(true)`, even with `localStorage['misfinanzas_biometric_lock'] = '1'`. Privacy mode round-trips through `localStorage`, and through memory when `getItem`, `setItem`, and `removeItem` each throw.
- **S3 — Enable / disable:**
  - Prompt `false` → `'denied'`, state `false`, no write. Prompt `true` → `'enabled'`, state and storage `true`, `isLocked === false`. Write rejection → `'error'`, state `false`. Two concurrent calls prompt once.
  - `disableBiometricLock()` → `'disabled'`, state `false`, key deleted. Delete rejection → `'error'`, state stays `true`.
- **S4 — Fail-closed cold start & overlay containment:**
  - With `status: 'authenticated'` and preference reads still pending, `RootLayout` renders `auth-hydrating-view` and no `Stack`. When the reads resolve with the lock `'1'`, the first render containing `Stack` also contains `lock-unlock-button`.
  - The same result holds when the lock read rejects.
  - While locked: `app-content` has `pointerEvents="none"`, `accessibilityElementsHidden === true`, and `importantForAccessibility="no-hide-descendants"`; the registered `hardwareBackPress` handler returns `true`; `Keyboard.dismiss` was called.
  - If the prompt resolves `false`, the overlay remains and no second prompt starts by itself.
  - After unlock, the overlay unmounts, the back handler is removed, and the `app-content` props are restored.
- **S5 — Unlock:** Two concurrent `unlock()` calls invoke the prompt once. Success sets `isLocked === false`. After a failed prompt, `isPrompting === false` and a later `unlock()` invokes the prompt again.
- **S6 — Grace & cover:** Given lock enabled and unlocked at time `t`:
  - `background(t)`, `active(t + 29_999)` → unlocked; `active(t + 30_000)` → locked.
  - `background(t)`, `active(t + 10_000)`, `inactive`, `active(t + 60_000)` → unlocked (`backgroundedAt` was reset).
  - `background(t)`, `background(t + 20_000)`, `active(t + 30_000)` → locked (first timestamp kept).
  - `background(t)`, `active(t - 1)` → locked (clock moved backwards).
  - `background(t)` while `isPrompting`, then `active(t + 60_000)` → not newly locked.
  - With the lock disabled, no sequence sets `isLocked`.
  - `app-switcher-cover` renders for `inactive` and `background`; it does not render when active, locked, prompting, unauthenticated, lock disabled, or on Web.
- **S7 — Escape & session scoping:**
  - Pressing `lock-logout-button` calls `useAuthStore.logout` once.
  - For each of `logout()`, `logoutAll()`, the unauthorized handler, `hydrate()` without a refresh token, `hydrate()` with auth rejection, `login()`, and `register()`: starting from lock enabled and locked, the end state is `biometricLockEnabled === false`, `isLocked === false`, the lock key deleted, and `privacyMode` unchanged. The same end state holds when `deleteItemAsync` rejects, except that the key may remain.
  - `resetSessionScoped()` clears state before its first `await` (asserted without awaiting it).
  - `hydrate()` ending `offline` keeps `biometricLockEnabled` and `isLocked`.
  - No intermediate state during `logout()` / `logoutAll()` has `status === 'authenticated'` with `isLocked === false` (asserted with a pending `deleteItemAsync`).
  - Races: a reset during pending `hydratePreferences()` ends with the lock `false` and `preferencesHydrated === true`; a reset during a pending `enableBiometricLock()` returns `'denied'` and ends with the lock `false` and no stored key.
- **S8 — Biometric adapter & settings:**
  - `promptBiometric('x')` passes exactly `{ promptMessage: 'x', cancelLabel: 'Cancelar', disableDeviceFallback: false }`; it resolves `false` for `{ success: false }` and for a rejection. Availability returns the correct triple for no hardware, hardware without enrollment, enrolled, and a thrown error. The Web adapter returns all `false`.
  - `Configuración` renders each state in the §1.8 table, and `privacy-switch` on both native and Web. While availability is pending and the lock is off, neither the switch nor a hint renders. On iOS, when enabling returns `'denied'` and availability then reports no hardware, the Settings hint appears without refocusing.
  - With `Platform.OS === 'web'` and the native modules resolved with lock `'1'`: no `biometric-lock-switch`, no `AppLockOverlay`, no cover, and `biometricLockEnabled === false`.
- **S9 — Privacy masking:**
  - With `privacyMode === true`, `SaldoCard` (both variants), `ComparacionMensualCard`, `TransaccionItem` (including `tipo: 'gasto'`), and `ResumenScreen` with savings (ARS and USD) and budgets show the masked string with no `-` and no digits in each amount, and expose `Monto oculto` in the accessibility label. Distinct known amounts used in fixtures appear nowhere in the rendered tree.
  - With `privacyMode === false`, the output equals today's text (`-$ 1.234,56` for a `gasto`).
  - Pressing `privacy-toggle` on `Inicio` flips the state, the label, and the stored preference.
  - In `ResumenScreen`, the mocked `CartesianChart` and `PolarChart` receive no `axisOptions`, `xAxis`, `yAxis`, `frame`, or `font` prop.
  - `grep -rnE "formatMoney\(|formatArgentineNumber\(" app src/components` lists only `src/components/ui/MoneyText.tsx` and `app/editar-transaccion.tsx` (input prefill).
- **S10 — No regressions:**
  - `make fmt && make lint && make test && make scan && make build` exits `0`, with zero new `oxlint` warnings in touched files.
  - Existing P1.2 assertions pass unchanged. Allowed additive setup: `jest.mock('expo-local-authentication')`, and resetting `useSecurityStore` in `beforeEach`. `auth-guard.test.tsx` also injects `preferencesHydrated: true` and a no-op `hydratePreferences`, mirroring its existing `hydrate` mock, because it asserts an exact render count.

## 3. Rollback

Revert the merge commit and ship a new build. No server state or migrations are involved. Stored keys (`misfinanzas_biometric_lock`, `misfinanzas_privacy_mode`) become inert; no data loss. Because this change adds a native module, its JavaScript must not be delivered as an OTA update to binaries built without it.

## 4. Manual Device Verification (Ask First — human-executed)

Before P1.3 is marked complete, a human verifies on a physical Android device (and iOS if available) using a development build. Expo Go cannot exercise Face ID. An iOS build first needs `ios.bundleIdentifier`, which `app.json` does not define; adding it is not part of this change.

1. Enable the lock, kill the app, relaunch → prompt, with no flash of amounts.
2. Background under 30 s → no prompt; over 30 s → prompt.
3. Cancel → stays locked; `Desbloquear` prompts again.
4. Device-credential fallback unlocks and does not re-lock immediately.
5. Android Back while locked (both after cold start and after resume) does not navigate or reveal content.
6. Lock with the keyboard open in `agregar-transaccion` → keyboard closes; after unlock, the typed values are still there.
7. `Cerrar sesión` from the overlay → login, and the lock is OFF after the next login.
8. iOS app switcher shows the cover. On Android, record what the recents thumbnail shows (known residual, D10).
