# Handoff: `screen-capture-protection` (`finance-app`)

- **Current Phase:** `Complete`
- **Risk Tier:** Tier 2 (Feature)
- **Author Agent:** antigravity
- **Branch:** `feat/screen-capture-protection` (from `main` @ `ab6a91c`)

## Context & Decisions
- **Origin:** Follow-up to P1.3 `biometric-lock-privacy-mode` (PR #7), closing the D10 residual risk in [ADR 0002](../../docs/adr/0002-biometric-lock-privacy-mode.md).
- **D1 (human-confirmed `2026-12-22`):** Always active on mobile (Opción A); no opt-out toggle in Settings.
- **D2 (human-confirmed `2026-12-22`):** Active on login/register screens as well as authenticated screens (app-wide from `RootLayout` mount).
- **D3 (human-confirmed `2026-12-22`):** Approved adding `expo.android.blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"]` in `app.json` after Claude Audit Round 1 flagged the manifest-merge exposure.
- **Build note (human-confirmed `2026-12-22`):** No EAS native build yet; real-device build/verification is deferred until after the "Pajarito" rebrand and Figma redesign.

## Build Progress
- **Spec Approved (`2026-12-22`):** Human approved `spec.md` (`LINT_OK`); ADR 0003 marked `Accepted`.
- **T1 — Done (`2026-12-22`):** RED observed (`Cannot find module 'expo-screen-capture'`), then installed `expo-screen-capture@~8.0.10` via `npx expo install`, implemented `src/services/screenCapture.{ts,web.ts}` and `tests/screenCapture{.web,}.test.ts`. `make fmt && make lint && make test && make scan` exit `0` (20 suites / 173 tests, `S1.1 OK`).
- **T2 — Done (`2026-12-22`):** RED observed (6 native mount/unmount assertions failed), then wired `app/_layout.tsx` mount/unmount effect, added `tests/screen-capture-layout.test.tsx`, added `expo-screen-capture` mocks to `tests/app-lock.test.tsx` and `tests/auth-guard.test.tsx`, and updated ADR 0002 D10 cross-reference.
- **Audit Round 1 (`2026-12-22`, Claude):** `FAIL` — 1 Blocking (`expo-screen-capture`'s internal `AndroidManifest.xml` declares `READ_MEDIA_IMAGES`), 5 NonBlocking (lazy load, `__DEV__` warnings, iOS `hydrating`/`offline` rows, `README.md`, raw evidence).
- **Round 1 Fixes (`2026-12-22`):** With human approval, added `expo.android.blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"]` in `app.json` and updated `spec.md` (`A4`, `S1.1`, `§4`) + ADR 0003; switched `screenCapture.ts` to lazy `require` + PII-free `__DEV__` warnings; added iOS `hydrating`/`offline` rows in `tests/screen-capture-layout.test.tsx`; updated `README.md`.
- **Verification Round 2 (`2026-12-22`, raw stdout captured):**
  - `make fmt` → PASS (74 files)
  - `make lint` → PASS (`oxlint` 0 errors, 6 pre-existing warnings, 0 new warnings + `tsc --noEmit`)
  - `make test` → PASS (21 suites, 182 tests)
  - `make scan` → PASS (`total_high_critical: 24, baseline_count: 24, unlisted: [], expired: []`)
  - `make build` → PASS (Android `.hbc` + Web `.js`)
  - `S1.1` check → `S1.1 OK: ~8.0.10 blockedPermissions: [ 'android.permission.READ_MEDIA_IMAGES' ]`
  - `S1.2` bundle isolation gate → `S1.2 BUNDLE ISOLATION: OK`
  - **Audit Round 2 (`2026-12-22`, Claude):** **`REVIEW_VERDICT: PASS`** (`S1.1`–`S4.1` all `met`, 0 Blocking, 3 NonBlocking observations noted).
- **Pending:** Local commit(s) and PR/merge; real-device check deferred to next native build after "Pajarito" rebrand.

## Delegation Sessions

| Task | Agent | Model | Session ID | Worktree | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T2 Review | jd-judge-a | inherit | c24c53a6-131a-496b-81a5-3be43418f300 | - | 2026-12-22 |
| audit-r1 | claude | opus | 8c2a9f29-ba23-4152-b6ae-dc0a49a41e08 | - | 2026-12-22 |
| audit-r2 | claude | opus | dd8eddca-3be1-47ea-811d-316132a472aa | - | 2026-12-22 |

## Prompt Versions
- None (in-session read-only diff review via `jd-judge-a`).
| audit-r1 | reviewer/adversarial-diff-review@v5 | - | opus | - | FAIL |
| audit-r2 | reviewer/adversarial-diff-review@v5 | - | opus | - | PASS |
