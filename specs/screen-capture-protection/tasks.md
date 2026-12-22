# Implementation Tasks: `screen-capture-protection`

- **Spec Reference:** `specs/screen-capture-protection/spec.md` (`Status` must be `Approved` before execution)
- **Delivery Strategy:** Bottom-up TDD (`Red -> Green -> Refactor`), reviewable vertical slices (`<= 400` authored changed lines per commit, excluding generated `package-lock.json`).

---

## Task Breakdown

### `T1`: `Dependency & Screen Capture Adapter`
- **Covers Spec IDs:** `S1.1`, `S2.1`, `S2.2`, `S2.3`, `S2.4`
- **Dependencies:** `None`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `package.json`, `package-lock.json`
  - `src/services/screenCapture.ts`
  - `src/services/screenCapture.web.ts`
  - `tests/screenCapture.test.ts`
  - `tests/screenCapture.web.test.ts`
- **Acceptance Criteria:**
  - [x] RED tests written and observed failing.
  - [x] `expo-screen-capture` installed via `npx expo install expo-screen-capture` (`~8.0.x`), zero permissions added to `app.json`.
  - [x] Minimal implementation of native & Web adapters passes tests GREEN.
  - [x] `make fmt && make lint && make test && make scan` exit `0`.
- **Verification Command:** `make fmt && make lint && make test && make scan`
- **Status:** `[x] done`

### `T2`: `RootLayout Wiring, Docs & Final Gate`
- **Covers Spec IDs:** `S1.2`, `S3.1`, `S3.2`, `S3.3`, `S4.1`
- **Dependencies:** `T1`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/_layout.tsx`
  - `tests/screen-capture-layout.test.tsx`
  - `tests/app-lock.test.tsx`, `tests/auth-guard.test.tsx` (additive mocks if needed)
  - `docs/adr/0003-screen-capture-protection.md`
  - `docs/adr/0002-biometric-lock-privacy-mode.md`
  - `specs/screen-capture-protection/handoff.md`
- **Acceptance Criteria:**
  - [x] RED tests written and observed failing.
  - [x] `RootLayout` wires `enableScreenCaptureProtection` / `disableScreenCaptureProtection` on native mount/unmount with Web no-op.
  - [x] `make fmt && make lint && make test && make scan && make build` and `S1.2` bundle isolation gate exit `0`.
  - [x] Post-build read-only diff review completes cleanly.
- **Verification Command:** `make fmt && make lint && make test && make scan && make build`
- **Status:** `[x] done`
