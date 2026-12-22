# Handoff: `biometric-lock-privacy-mode` (`finance-app`)

- **Current Phase:** Build
- **Risk Tier:** Tier 3 (Critical)
- **Author Vendor:** Claude Code (Opus 5.5)
- **Branch:** `feat/biometric-lock-privacy-mode` (from `main` @ `ae558a8`, after PR #6 merge)

## Context & Decisions
- **Origin:** P1.2 `auth-client-mobile-web` spec §Out of Scope deferred biometric lock and Privacy Mode to P1.3; `docs/reverse-spec-report.md` §3 tracks it as the remaining Security & Auth gap.
- **D1 (human-confirmed):** Lock is mobile-only; Web relies on P1.2 `sessionStorage` session; no PIN fallback.
- **D2–D7 (human-approved with the spec, `2026-12-16`):** proposed defaults accepted unchanged.
- **D8–D10 (human-confirmed `2026-12-16`):** fixed 30 s grace; charts in scope; `expo-screen-capture` deferred with residual risk in ADR 0002.

## Round 1 Fold-In: Deviations from the Suggested Fixes
- **I3:** The suggested `ExpoLocalAuthentication` needle cannot detect a leak: the string is absent from the library's web stub (`expo-local-authentication@17.0.8`). Replaced by `LocalAuthentication\.authenticateAsync` plus positive controls.
- **Open question 2 (charts):** The charts pass no axis or label configuration, so they draw no numbers today. The spec asserts they stay that way instead of adding masking code.
- **M2(d):** iOS reports a denied Face ID permission as `hasHardware: false`, so the guidance is attached to that state.
- **T2 split** into T2a/T2b to stay within the 400-line limit.

## T0 Spec-Challenge Round 1 (Verdict: NOT READY — 5 Blocking, 6 Important, 3 Minor)
Full report: [reviews/t0-spec-challenge-round1.md](./reviews/t0-spec-challenge-round1.md). Parent verified B2, B4, B5, I5, M1 against code (`useAuthStore.ts` hydrate/login/register paths, `TransaccionItem.tsx:65` sign prefix, `agregar-transaccion.tsx:182` `autoFocus`, `editar-transaccion.tsx:79` `formatArgentineNumber`, `GEMINI.md` handoff sections).
- **B1:** Cold-start fail-open flash (no `preferencesHydrated` gate). — Folded in (§1.4, §1.6, S4)
- **B2:** `resetSessionScoped` missing on `hydrate()` (no refresh / auth rejection) and `login()`/`register()`; sync in-memory reset before async delete. — Folded in (§1.4, §1.5, S7)
- **B3:** Availability must distinguish `hasHardware` vs `isEnrolled`; add ACs for `biometrics.ts` and native settings states. — Folded in (§1.3, §1.8, S8)
- **B4:** `TransaccionItem` `-` prefix leaks sign under masking. — Folded in (§1.7, S9)
- **B5:** Overlay must block Android Back, pointer events, and dismiss keyboard. — Folded in (§1.6, S4)
- **I1:** Exact `AppState` grace rules (reset `backgroundedAt`, clock skew, iOS `inactive`, cover tests). — Folded in (§1.4, §1.6, S6)
- **I2:** Lock-pref read failure is fail-open vs ADR fail-closed; write-failure handling; broader S2. — Folded in (§1.2, §1.4, S2, S3, ADR Decision 3)
- **I3:** S1 `faceIDPermission` check, `grep -c` exit trap, Web-bundle gate in T3/T5, `make scan` in T1. — Folded in (S1, T1, T3, T5)
- **I4:** Runtime `Platform.OS !== 'web'` guards in store + layout. — Folded in (§1.4, §1.6, S8)
- **I5:** Toggle on `Inicio` tab, pick one masking API, grep `formatArgentineNumber`, mock `victory-native`. — Folded in (§1.7, S9, T4)
- **I6:** P1.2 test suites need additive mocks / store reset under S10. — Folded in (S10, T2b, T3)
- **M1:** Handoff section names (`Delegation Sessions`, `Prompt Versions`); ADR status transition. — Applied (sections renamed)
- **M2–M3:** Minor state/UX invariants, masked a11y label, zero new `oxlint` warnings, iOS `bundleIdentifier`. — Folded in (§1.4, §1.7, §1.8, §4, S5, S10)

## T0 Spec-Challenge Round 2 (Verdict: READY — 0 Blocking, 2 Important, 5 Minor)
Full report: [reviews/t0-spec-challenge-round2.md](./reviews/t0-spec-challenge-round2.md). These edits were made after the verdict and have not been re-reviewed.
- **I-R2-1:** No `await` between `resetSessionScoped()` and the `status` change. — Folded in (§1.5, S7)
- **I-R2-2:** Re-read availability after a failed enable, so the iOS denial hint shows immediately. — Folded in (§1.8, S8)
- **M-R2-1 to M-R2-5:** Undefined `lock` action, single-flight enable, availability loading state, `frame` / `fetchDatos`, cover positioning, T2a size. — Folded in (§1.4, §1.6, §1.8, S3, S8, S9, T2a, T4)

## Build Progress
- **T1 — Done (`2026-12-16`):** RED observed (missing modules), then GREEN. `make fmt && make lint && make test && make scan && make build` exit `0` (72 tests, no new `oxlint` warnings, SCA `unlisted: []`); S1 plugin check exits `0`; `expo config --type introspect` shows `NSFaceIDUsageDescription`, `USE_BIOMETRIC`, and `USE_FINGERPRINT`. `expo install` resolved `~17.0.9`. The bundle isolation gate runs in T3.
- **T2a — Done (`2026-12-16`):** RED observed (missing module), then GREEN. `make fmt && make lint && make test` exit `0` (96 tests, no new `oxlint` warnings). 222 source + 310 test lines exceed the 400-line limit, so it was committed in two parts as `tasks.md` T2a provides.
- **T2b — Done (`2026-12-16`):** RED observed (16 failing cases), then GREEN. `make fmt && make lint && make test && make build` exit `0` (114 tests, no new `oxlint` warnings). Removing the reset from any of the seven paths, or awaiting before the status change, fails the suite.
- **T3 — Done (`2026-12-17`):** RED observed (17 failing cases), then GREEN. `make fmt && make lint && make test && make build` exit `0` (131 tests, no new `oxlint` warnings). Bundle isolation gate passes: both positive controls match and the Web bundle has no native biometric or SecureStore code. 18 of 19 deliberate faults fail the suite; the survivor (re-running the prompt effect when `isPrompting` changes) did not start a second prompt in the test, while an explicit auto-retry is caught. Real Back, keyboard, app-switcher, and flash behavior still needs the device check (spec §4).
- **T4 — Done (`2026-12-17`):** RED observed (missing module), then GREEN. `make fmt && make lint && make test` exit `0` (146 tests, no new `oxlint` warnings); `make build` and the bundle isolation gate also pass. The S9 grep lists only `MoneyText.tsx` and `editar-transaccion.tsx`. All 13 deliberate faults fail the suite. In `resumen.tsx` the budget amounts are now sibling `MoneyText` elements instead of nested `Text`, so each one exposes its own accessibility label. The slice exceeds 400 changed lines with tests, so it needs two commits.
- **T5 — Built and reviewed (`2026-12-17`), device check pending:** RED observed (17 failing cases), then GREEN. `make fmt && make lint && make test && make scan && make build` exit `0` (166 tests, no new `oxlint` warnings); the bundle isolation gate passes. All 14 deliberate faults fail the suite. The section lives in `src/components/features/SecuritySettings.tsx`, rendered by `configuracion.tsx`.
- **Final review (`2026-12-17`):** Gemini `REVIEW_VERDICT: PASS` (S1–S10, 0 blocking, 1 observation). The observation was confirmed and fixed test-first: disabling the lock while the app went to background could lock it on return, against S6. `onAppStateChange` now checks `biometricLockEnabled`. All gates pass again (167 tests). The fix was made after the verdict and has not been re-reviewed.
- **Re-review of `30e15cc` (`2026-12-22`):** Gemini `REVIEW_VERDICT: PASS` (0 blocking, 1 non-blocking). `make fmt && make lint && make test` exit `0` (167 tests); removing the fix makes only the new test fail. Non-blocking finding, fixed with human approval: spec §1.4 (`active` rule) omitted the `biometricLockEnabled` condition that S6 requires and the code applies.
- **Device check (`2026-12-22`, human, Android):** biometric unlock works and Privacy Mode masks amounts. The recents thumbnail shows the login/register screen (item 8).
- **Cold start confirmed (`2026-12-22`, human, Android):** closing and reopening the app offers biometric unlock (item 1). The login screen reported earlier appeared after `Cerrar sesión`, which ends the session by design (S7). iOS was not tested.
- **Open:** `make scan` fails on a new high advisory, `GHSA-rwwr-mcmf-whxp` (`plist@3.1.1`, transitive through `expo`; fixed in `5.0.1`). Not fixed or added to the baseline.
- **Next:** triage the `plist` advisory in a separate PR, then merge PR #7.

## Delegation Sessions
- `2026-12-14` — T0 Round 1: `ai-delegate gemini --prompt-id architect/spec-challenge --spec biometric-lock-privacy-mode --task T0 --tier 3` (`agy --mode plan`, `command(*)` denied; no session ID emitted). Verdict: NOT READY.
- `2026-12-16` — T0 Round 2: same command; session `79c07dd5-f045-47e0-9029-0c94113d2c70`. Verdict: READY (0 Blocking).
- `2026-12-17` — T5 final review: `ai-delegate gemini --prompt-id reviewer/adversarial-diff-review --task T5 --tier 3`; session `0730269c-3b54-4704-90ee-643f8bd28a5c`. Verdict: PASS.

- `2026-12-22` — T5 re-review of `30e15cc`: `ai-delegate gemini --prompt-id reviewer/adversarial-diff-review --task T5 --tier 3` (`gemini-4-carbon-high`); session `c92c901d-89f8-4fd0-8061-f9ceb9918ea9`. Verdict: PASS. A first attempt the same day timed out without a verdict.

## Prompt Versions
- `architect/spec-challenge` — resolved via `ai-workflow prompts resolve` on `2026-12-14` (library HEAD; no explicit version tag emitted).
- `architect/spec-challenge@v3` — T0 Round 2, `2026-12-16`.
- `reviewer/adversarial-diff-review@v3` — T5 final review, `2026-12-17`.
- `reviewer/adversarial-diff-review@v5` — T5 re-review of `30e15cc`, `2026-12-22`.
