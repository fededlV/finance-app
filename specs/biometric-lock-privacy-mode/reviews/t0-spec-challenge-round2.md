## Verdict: `READY FOR APPROVAL`

0 **Blocking**, 2 **Important**, and 5 **Minor** findings remain. All 5 Round 1 Blocking findings (B1–B5) and all 6 Important findings (I1–I6) are resolved; folding the 2 Important refinements below before (or during) approval is strongly recommended to eliminate a subtle `logout()` overlay-flash footgun and a first-time iOS Face ID denial UX gap.

---

### 1. Round 1 Finding Disposition (Independently Verified)

| ID | Status | Evidence / Spec Reference |
| :--- | :--- | :--- |
| **B1** | **RESOLVED** | [spec.md](specs/biometric-lock-privacy-mode/spec.md#L49-L52), [spec.md](specs/biometric-lock-privacy-mode/spec.md#L72-L73), [S4](specs/biometric-lock-privacy-mode/spec.md#L130-L132) — adds `preferencesHydrated`, parallel startup, `auth-hydrating-view` gate until hydrated, and atomic `set()`. |
| **B2** | **RESOLVED** | [spec.md](specs/biometric-lock-privacy-mode/spec.md#L59), [§1.5](specs/biometric-lock-privacy-mode/spec.md#L65-L69), [S7](specs/biometric-lock-privacy-mode/spec.md#L147-L150) — covers all 7 paths in [useAuthStore.ts](src/store/useAuthStore.ts#L52-L183), preserves `offline`, and specifies sync reset before async delete (see **I-R2-1** for the `logout()`/`logoutAll()` `await` ordering refinement). |
| **B3** | **RESOLVED** | [§1.3](specs/biometric-lock-privacy-mode/spec.md#L43-L46), [§1.8](specs/biometric-lock-privacy-mode/spec.md#L92-L103), [S8](specs/biometric-lock-privacy-mode/spec.md#L151-L154) — `{ hasHardware, isEnrolled, available }`, adapter ACs, and full native/Web settings matrix. |
| **B4** | **RESOLVED** | [§1.7](specs/biometric-lock-privacy-mode/spec.md#L81-L86), [S9](specs/biometric-lock-privacy-mode/spec.md#L156-L157) — `MoneyText` absorbs `negative` from [TransaccionItem.tsx](src/components/ui/TransaccionItem.tsx#L64-L67) and suppresses `-` when masked. |
| **B5** | **RESOLVED** | [§1.6](specs/biometric-lock-privacy-mode/spec.md#L74-L75), [S4](specs/biometric-lock-privacy-mode/spec.md#L133-L135) — `pointerEvents`, `zIndex`/`elevation`, `hardwareBackPress` consumer, and `Keyboard.dismiss()` on mount. |
| **I1** | **RESOLVED** | [§1.4](specs/biometric-lock-privacy-mode/spec.md#L49), [§1.4](specs/biometric-lock-privacy-mode/spec.md#L60-L63), [§1.6](specs/biometric-lock-privacy-mode/spec.md#L78), [S6](specs/biometric-lock-privacy-mode/spec.md#L137-L144) — exact `backgroundedAt` reset, clock skew, repeated `background`, `isPrompting`, and `app-switcher-cover` tests. |
| **I2** | **RESOLVED** | [§1.2](specs/biometric-lock-privacy-mode/spec.md#L38-L41), [§1.4](specs/biometric-lock-privacy-mode/spec.md#L54-L56), [S2](specs/biometric-lock-privacy-mode/spec.md#L124-L126), [S3](specs/biometric-lock-privacy-mode/spec.md#L127-L129), [ADR 0002](docs/adr/0002-biometric-lock-privacy-mode.md#L15) — fail-closed reads align spec & ADR; write/delete failures and all 3 `Storage` throws covered. |
| **I3** | **RESOLVED** | [S1](specs/biometric-lock-privacy-mode/spec.md#L113-L123), [tasks.md](specs/biometric-lock-privacy-mode/tasks.md#L15), [T3](specs/biometric-lock-privacy-mode/tasks.md#L30), [T5](specs/biometric-lock-privacy-mode/tasks.md#L40) — `faceIDPermission` verified, `grep -c` trap removed, positive controls added, `make scan` in T1, bundle gate in T3/T5. |
| **I4** | **RESOLVED** | [§1.4](specs/biometric-lock-privacy-mode/spec.md#L51), [§1.6](specs/biometric-lock-privacy-mode/spec.md#L74-L78), [S8](specs/biometric-lock-privacy-mode/spec.md#L154) — runtime `Platform.OS === 'web'` guards in store and layout, tested with native modules resolved. |
| **I5** | **RESOLVED** | [§1.7](specs/biometric-lock-privacy-mode/spec.md#L81-L90), [S9](specs/biometric-lock-privacy-mode/spec.md#L155-L160), [T4](specs/biometric-lock-privacy-mode/tasks.md#L33) — single `<MoneyText>` API, toggle on `Inicio` ([index.tsx](app/(tabs)/index.tsx#L28-L36)), `formatArgentineNumber` grep exception ([editar-transaccion.tsx](app/editar-transaccion.tsx#L79)), `victory-native` mock noted. |
| **I6** | **RESOLVED** | [S10](specs/biometric-lock-privacy-mode/spec.md#L163), [T2b](specs/biometric-lock-privacy-mode/tasks.md#L23), [T3](specs/biometric-lock-privacy-mode/tasks.md#L28) — explicitly allows additive `expo-local-authentication` mock and `useSecurityStore` reset/hydration injection in [auth-guard.test.tsx](tests/auth-guard.test.tsx#L59-L71) and `useAuthStore` consumers ([auth-screens.test.tsx](tests/auth-screens.test.tsx#L5)). |
| **M1** | **RESOLVED** | [handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L36-L40), [tasks.md](specs/biometric-lock-privacy-mode/tasks.md#L9) — `## Delegation Sessions`, `## Prompt Versions`, and ADR 0002 `Accepted` transition present. |
| **M2** | **NOT RESOLVED** | (a), (b), (c), (e) are resolved ([§1.4](specs/biometric-lock-privacy-mode/spec.md#L50-L57), [S3](specs/biometric-lock-privacy-mode/spec.md#L128-L129), [S5](specs/biometric-lock-privacy-mode/spec.md#L136)). **M2(d) is incomplete:** on first-time iOS opt-in denial, availability is only re-read on screen focus ([§1.8](specs/biometric-lock-privacy-mode/spec.md#L103)), so the Settings hint does not appear after tapping "Don't Allow" (see **I-R2-2**). |
| **M3** | **RESOLVED** | [§1.7](specs/biometric-lock-privacy-mode/spec.md#L82), [S9](specs/biometric-lock-privacy-mode/spec.md#L156), [S10](specs/biometric-lock-privacy-mode/spec.md#L162), [§4](specs/biometric-lock-privacy-mode/spec.md#L171) — masked a11y label, zero new `oxlint` warnings, and iOS `bundleIdentifier` note all included. |

---

### 2. Challenge of Handoff Deviations ([handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L14-L18))

- **I3 (`LocalAuthentication\.authenticateAsync` + positive controls):** **Accepted (improvement).** Parent tarball inspection confirmed `ExpoLocalAuthentication.web.js` lacks `ExpoLocalAuthentication`, whereas `LocalAuthentication.js` contains `LocalAuthentication.authenticateAsync`. Positive controls make the gate fail-loud if files are missing or adapters are unreferenced.
- **Open question 2 (charts):** **Accepted with Minor gap (M-R2-3).** Verified in [resumen.tsx](app/(tabs)/resumen.tsx#L256-L258) and [resumen.tsx](app/(tabs)/resumen.tsx#L457-L471) that neither `PolarChart` nor `CartesianChart` configures axes/labels; asserting they stay label-free is cleaner than dead masking code, though S9 omits `frame`.
- **M2(d) (attach iOS denial guidance to `!hasHardware`):** **Challenged (see I-R2-2).** Attaching the copy to `!hasHardware` on iOS matches `LAError.biometryNotAvailable`, but because `Configuración` only re-reads availability on screen focus, an in-place first-time "Don't Allow" never triggers the hint during that visit.
- **T2 split into T2a/T2b:** **Accepted.** Necessary to stay within the `<= 400` authored changed lines cap in [AGENTS.md](AGENTS.md#L68).

---

### 3. Findings (Round 2)

#### Blocking
None.

#### Important

1. **I-R2-1 — Ambiguous `await` placement for `resetSessionScoped()` in `logout()` / `logoutAll()` risks dropping `AppLockOverlay` while still `authenticated`**
   - **Ref:** [spec.md §1.5](specs/biometric-lock-privacy-mode/spec.md#L65-L66), [S7](specs/biometric-lock-privacy-mode/spec.md#L146-L148), [useAuthStore.ts](src/store/useAuthStore.ts#L148-L183), [app/_layout.tsx](app/_layout.tsx#L31-L89)
   - **Issue:** §1.5 states *"Its synchronous part runs before the `set()` that changes `status`"*, while `resetSessionScoped()` returns `Promise<void>` (sync `isLocked: false` followed by async `SecureStore.deleteItemAsync`). If T2b implements `await useSecurityStore.getState().resetSessionScoped(); set({ status: 'unauthenticated', ... });` in `logout()`/`logoutAll()`, then during the native `deleteItemAsync` `await`, `status` is still `'authenticated'` while `isLocked` is already `false`. `AppLockOverlay` unmounts and restores `pointerEvents="auto"`, flashing local React screen state not cleared by `useFinanceStore.reset()` (e.g., unsaved `monto` in [agregar-transaccion.tsx](app/agregar-transaccion.tsx#L47) / [editar-transaccion.tsx](app/editar-transaccion.tsx#L60), or local `ahorros` state in [resumen.tsx](app/(tabs)/resumen.tsx#L33)). Conversely, calling `void resetSessionScoped()` without awaiting races with S7's deterministic key-deleted assertion after `await logout()`.
   - **Fix:** Specify in §1.5 that in `logout()` and `logoutAll()`, there must be **no `await`** between invoking `resetSessionScoped()` and calling `set({ status: 'unauthenticated', ... })` (capture `const resetPromise = useSecurityStore.getState().resetSessionScoped()`, call `set(...)` synchronously in the same turn, then `await resetPromise` before returning).

2. **I-R2-2 — First-time iOS Face ID permission denial in `Configuración` shows no Settings guidance until refocus (M2(d) / `pack-mobile-rn` #2)**
   - **Ref:** [spec.md §1.8](specs/biometric-lock-privacy-mode/spec.md#L98-L103), [S8](specs/biometric-lock-privacy-mode/spec.md#L153), [handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L17), [pack-mobile-rn](.agents/skills/pack-mobile-rn/SKILL.md#L10)
   - **Issue:** Before the user has been prompted on iOS, `getBiometricAvailability()` resolves `available: true`, so the switch is enabled. When the user enables the switch and taps "Don't Allow" on the system Face ID dialog, `enableBiometricLock()` returns `'denied'`. Because an iOS system alert does not trigger React Navigation screen focus, availability is not re-read, so the switch snaps back to OFF and stays enabled with zero Settings hint until the user leaves and re-enters `Configuración`.
   - **Fix:** Update §1.8 L103 to re-read `getBiometricAvailability()` whenever `enableBiometricLock()` returns `'denied'` (in addition to screen focus), so iOS immediately transitions the row to the disabled `!hasHardware` state with the Settings hint. Add an S8 test asserting this transition on iOS.

#### Minor

1. **M-R2-1 — Stray undefined `lock` action in §1.4 & unspecified return value / double-tap guard on `enableBiometricLock()`**
   - **Ref:** [spec.md §1.4](specs/biometric-lock-privacy-mode/spec.md#L51-L55), [spec.md §1.8](specs/biometric-lock-privacy-mode/spec.md#L103)
   - **Issue:** (a) L51 lists a `lock` action (`enableBiometricLock, lock, unlock`) that is never defined in §1.4 or `tasks.md`. (b) L53 does not state what `enableBiometricLock()` returns if generation changed mid-call (returning `'denied'` avoids a spurious `notifyMessage` alert during session expiry). (c) Unlike `unlock()`, `enableBiometricLock()` has no single-flight / switch-disabled-while-busy guard against double-tapping `biometric-lock-switch` and triggering concurrent `authenticateAsync` calls.
   - **Fix:** Remove `lock` from L51 (or define it), state that a generation-aborted `enableBiometricLock()` returns `'denied'`, and make `enableBiometricLock()` single-flight (or disable the switch while toggling).

2. **M-R2-2 — Unspecified initial loading state for `getBiometricAvailability()` in `Configuración`**
   - **Ref:** [spec.md §1.8](specs/biometric-lock-privacy-mode/spec.md#L94-L103)
   - **Issue:** If `Configuración` initializes availability to `{ hasHardware: false, isEnrolled: false, available: false }` before the async check resolves, iOS will briefly flash the `"Face ID no está disponible o el permiso fue denegado"` hint on every visit.
   - **Fix:** Note in §1.8 that availability starts `null` (row omitted or loading until first read resolves, unless `biometricLockEnabled` is already `true`).

3. **M-R2-3 — S9 chart prop assertion omits `frame` and T4 test note omits `fetchDatos`**
   - **Ref:** [spec.md S9](specs/biometric-lock-privacy-mode/spec.md#L159), [tasks.md T4](specs/biometric-lock-privacy-mode/tasks.md#L33), [resumen.tsx](app/(tabs)/resumen.tsx#L58-L72)
   - **Issue:** Parent's inspection of `victory-native`'s `CartesianChart.tsx` identified `axisOptions`, `xAxis`, `yAxis`, and `frame` as the axis/frame props, but S9 omits `frame`. Also, mounting `ResumenScreen` in T4 invokes `useFinanceStore.getState().fetchDatos()` on mount (`resumen.tsx:62`), which hits 6+ `api.*` endpoints unless stubbed alongside `api.getAhorros` / `api.getResumen`.
   - **Fix:** Add `frame` to S9 L159 and note stubbing `fetchDatos` in T4.

4. **M-R2-4 — `app-switcher-cover` overlay positioning not explicitly specified**
   - **Ref:** [spec.md §1.6](specs/biometric-lock-privacy-mode/spec.md#L75-L78)
   - **Issue:** L78 specifies `testID="app-switcher-cover"`, opaque, no amounts, but omits `StyleSheet.absoluteFill` + `zIndex` + Android `elevation` (specified for `AppLockOverlay` on L75).
   - **Fix:** Require `StyleSheet.absoluteFill`, `zIndex`, and `elevation` on `app-switcher-cover` so it covers `app-content` reliably.

5. **M-R2-5 — T2a slice is close to the 400-line commit ceiling**
   - **Ref:** [tasks.md T2a](specs/biometric-lock-privacy-mode/tasks.md#L17-L20), [AGENTS.md](AGENTS.md#L68)
   - **Issue:** `useSecurityStore.ts` (~160 lines) plus comprehensive unit tests for S3/S5/S6/S7-races/S8-web (~200–240 lines) will land near ~360–400 authored changed lines.
   - **Fix:** Use concise table-driven Jest cases (`it.each`) in `tests/useSecurityStore.test.ts` (or split store tests if needed) to stay strictly `<= 400` authored lines.

---

### 4. Unverified Claims (`Unverified (shell denied in headless mode)`)

- Current `make fmt && make lint && make test && make scan && make build` baseline (Parent confirmed not run in this session; no code changed).
- Whether installing `expo-local-authentication` (`~17.0.8` / `17.0.9`) introduces any unlisted high/critical SCA advisories under `make scan` (not installed yet; gated in T1).
- Whether Metro/Hermes production export (`make build`) preserves the `LocalAuthentication.authenticateAsync` string verbatim in `android/*.hbc` (positive control in T3/T5 will fail loudly if not).
- Git branch/base-commit claim (`feat/biometric-lock-privacy-mode` from `main @ ae558a8`) in [handoff.md](specs/biometric-lock-privacy-mode/handoff.md#L6).

REVIEW_VERDICT: READY
