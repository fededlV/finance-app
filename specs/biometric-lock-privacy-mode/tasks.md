# Tasks: `biometric-lock-privacy-mode` (`finance-app`)

- **Spec:** [spec.md](./spec.md)
- **Risk Tier:** Tier 3 (Critical — all slices inherit Tier 3 governance, `<= 400` authored changed lines per commit [excluding generated `package-lock.json`], `make fmt && make lint && make test` green on every slice)

## Task Slices

### T0 — Cross-Vendor Spec-Challenge (Pre-Approval Gate)
- **Scope:** Run read-only `architect/spec-challenge` (cross-vendor) against `specs/biometric-lock-privacy-mode/{spec,tasks,handoff}.md` and `docs/adr/0002-biometric-lock-privacy-mode.md`; fold Blocking/Important findings; human sets `Status: Approved` in the spec and `Status: Accepted` in ADR 0002.
- **Verification:** `REVIEW_VERDICT: READY` + human `Status: Approved`.

### T1 — Dependency, Preference Storage & Biometric Adapter
- **Scope:** `npx expo install expo-local-authentication`; `app.json` plugin with `faceIDPermission`; `src/services/preferencesStore{,.web}.ts`; `src/services/biometrics{,.web}.ts`; tests `tests/preferencesStore.test.ts`, `tests/preferencesStore.web.test.ts` (`@jest-environment jsdom`), `tests/biometrics.test.ts` (explicit `jest.mock('expo-local-authentication')`, plus the Web adapter).
- **Covers:** S1 (config and version), S2, S8 (adapter).
- **Verification:** `make fmt && make lint && make test && make scan && make build` + S1 `node -e` check. The bundle isolation gate is not run here: no route imports the adapters yet.

### T2a — Security Store
- **Scope:** `src/store/useSecurityStore.ts` (hydration, generation counter, serialized writes, enable/disable, single-flight `unlock`, grace rules, privacy toggle, `resetSessionScoped`, Web guards); `tests/useSecurityStore.test.ts` (table-driven with `it.each`; if the slice exceeds 400 authored lines, split enable/disable/privacy into a second commit).
- **Covers:** S3, S5, S6 (state), S7 (reset semantics and races), S8 (Web store guard).
- **Verification:** `make fmt && make lint && make test`

### T2b — Session Boundaries
- **Scope:** wire `resetSessionScoped()` into the seven `useAuthStore` paths of spec §1.5; additive setup and assertions in `tests/useAuthStore.test.ts`; additive mocks in other suites that import `useAuthStore`, where needed.
- **Covers:** S7 (auth paths, offline), S10 (P1.2 suites).
- **Verification:** `make fmt && make lint && make test`

### T3 — Lock Gate UI & AppState Wiring
- **Scope:** `src/components/features/AppLockOverlay.tsx`; `app/_layout.tsx` hydration gate, content wrapper, overlay, `AppState` listener, app-switcher cover; `tests/app-lock.test.tsx`; additive setup in `tests/auth-guard.test.tsx`.
- **Covers:** S4, S6 (cover), S7 (overlay logout), S8 (no overlay on Web), S1 (isolation gate).
- **Verification:** `make fmt && make lint && make test && make build` + S1 bundle isolation gate.

### T4 — Privacy Mode Masking
- **Scope:** `src/components/ui/MoneyText.tsx`; migrate `SaldoCard`, `ComparacionMensualCard`, `TransaccionItem`, `resumen.tsx`; `privacy-toggle` in the `Inicio` header; `tests/privacy-mode.test.tsx` (mocks `victory-native`, `api.getAhorros` / `api.getResumen`, and the store's `fetchDatos`).
- **Covers:** S9.
- **Verification:** `make fmt && make lint && make test` + S9 grep.

### T5 — Settings UI, Docs & Final Gate
- **Scope:** `SEGURIDAD` section in `app/(tabs)/configuracion.tsx`; `tests/settings-security.test.tsx`; update `README.md`, `docs/reverse-spec-report.md` (mark P1.3 resolved), `handoff.md`.
- **Covers:** S8 (settings), S10.
- **Verification:** `make fmt && make lint && make test && make scan && make build` + S1 bundle isolation gate; then cross-vendor `reviewer/adversarial-diff-review` with parent-executed outputs; human manual device check (spec §4).

## Order

`T0 → T1 → T2a → T2b → T3 → T4 → T5`. The lock cannot be enabled by a user until T5 adds the switch, so intermediate commits expose no partial lock.
