# Implementation Tasks: `pajarito-rebrand-wallets-ui`

- **Spec Reference:** `specs/pajarito-rebrand-wallets-ui/spec.md` (`Status` must be `Approved` before execution)
- **Delivery Strategy:** Bottom-up TDD (`Red -> Green -> Refactor`), reviewable vertical slices (`<= 400` authored changed lines per commit, excluding `package-lock.json` and binary assets). Split a task into several commits when it would exceed the limit.
- **Suggested PRs:** `T1-T3` (foundation), `T4-T9` (existing screens), `T10-T13` (wallets).

---

## Task Breakdown

### `T1`: `Tokens, Fonts & Theme Preference`
- **Covers Spec IDs:** `S1.1`, `S1.2`, `S1.3`, `S1.5`
- **Dependencies:** `None`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `src/theme/**`
  - `global.css`
  - `tailwind.config.js`
  - `src/store/useThemeStore.ts`
  - `src/services/preferencesStore.ts`
  - `src/services/preferencesStore.web.ts`
  - `app/_layout.tsx`
  - `package.json`
  - `package-lock.json`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test && make scan`
- **Status:** `[x] done`

### `T2`: `Brand Identity & Assets`
- **Covers Spec IDs:** `S2.1`, `S2.2`
- **Dependencies:** `T1`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app.json`
  - `assets/**`
  - `src/components/ui/PajaritoLogo.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T3`: `Responsive Navigation Shell`
- **Covers Spec IDs:** `S3.1`, `S3.2`, `S3.3`, `S3.4`
- **Dependencies:** `T1, T2`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/_layout.tsx`
  - `src/components/layout/**`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T4`: `Shared UI & Inicio`
- **Covers Spec IDs:** `S2.3`, `S4.1`, `S4.3`
- **Dependencies:** `T3`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/index.tsx`
  - `src/components/ui/**`
  - `src/components/features/SaldoCard.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T5`: `Movimientos`
- **Covers Spec IDs:** `S4.1`, `S4.3`
- **Dependencies:** `T4`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/transacciones.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T6`: `Análisis`
- **Covers Spec IDs:** `S4.1`, `S4.2`, `S4.3`
- **Dependencies:** `T4`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/resumen.tsx`
  - `src/components/features/ComparacionMensualCard.tsx`
  - `src/mocks/data.ts`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T7`: `Movement Forms`
- **Covers Spec IDs:** `S4.1`
- **Dependencies:** `T4`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/agregar-transaccion.tsx`
  - `app/editar-transaccion.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T8`: `Ajustes, Lock Overlay & Root States`
- **Covers Spec IDs:** `S1.3`, `S4.1`
- **Dependencies:** `T4`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/configuracion.tsx`
  - `src/components/features/SecuritySettings.tsx`
  - `src/components/features/AppLockOverlay.tsx`
  - `app/_layout.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T9`: `Auth Screens (presentation only)`
- **Covers Spec IDs:** `S2.4`
- **Dependencies:** `T4`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(auth)/_layout.tsx`
  - `app/(auth)/login.tsx`
  - `app/(auth)/register.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T10`: `Wallets Domain, Mock Repository & Store`
- **Covers Spec IDs:** `S5.1`, `S5.2`, `S5.3`, `S5.4`
- **Dependencies:** `None`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `src/types/wallets.ts`
  - `src/utils/yield.ts`
  - `src/services/wallets/**`
  - `src/store/useWalletsStore.ts`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T11`: `Wallets List & Inicio Card`
- **Covers Spec IDs:** `S6.1`, `S6.5`, `S4.3`
- **Dependencies:** `T4, T10`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/billeteras.tsx`
  - `src/components/features/wallets/**`
  - `app/(tabs)/index.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T12`: `New Wallet Form`
- **Covers Spec IDs:** `S6.2`, `S6.3`, `S6.4`
- **Dependencies:** `T11`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `app/(tabs)/nueva-billetera.tsx`
  - `src/components/features/wallets/**`
  - `app/_layout.tsx`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [x] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test`
- **Status:** `[x] done`

### `T13`: `Docs & Final Gate`
- **Covers Spec IDs:** `S1.4`, `S7.1`, `S7.2`
- **Dependencies:** `T1-T12`
- **Route:** `worker`
- **Risk Tier:** `medium`
- **Target Modules / Files:**
  - `README.md`
  - `GLOSSARY.md`
  - `docs/adr/0004-design-tokens-and-wallets-adapter.md`
  - matching files under `tests/`
- **Acceptance Criteria:**
  - [x] RED test written and observed failing.
  - [x] Minimal implementation passes tests GREEN.
  - [ ] Verification command exits `0`.
- **Verification Command:** `make fmt && make lint && make test && make scan && make build`
- **Status:** `[ ] blocked` (`make scan` fails on `GHSA-67qx-9g9r-35qr`, already on `main`; the baseline change needs human approval. Every other gate passes.)
