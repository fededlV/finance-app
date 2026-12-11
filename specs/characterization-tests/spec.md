# Spec: Characterization Test Suite (`finance-app`)

- **Change:** `characterization-tests`
- **Status:** Approved
- **Risk Tier:** Tier 2 (Feature — adds test `devDependencies` and `tests/**`; zero High-Risk Surfaces touched)
- **Date:** `2026-12-10`

## 1. Goal & Scope

Build a fast, deterministic characterization test suite for `finance-app` using **Jest + `jest-expo` + `@testing-library/react-native`** covering currency math, API client error/envelope handling, and Zustand store selectors/actions before refactoring the mobile app for P0.4/P1.

### In Scope
- Add `jest`, `jest-expo` (`~54.0.18`), `@testing-library/react-native`, and `@types/jest` as `devDependencies` in `package.json`.
- Configure `jest.config.js` using preset `jest-expo` and matching `tests/**/*.test.{ts,tsx}`.
- Add characterization test suites under `tests/`:
  1. `tests/currency.test.ts`: `toCents`, `fromCents`, `formatArgentineNumber` (zero, positive, negative, thousands), `parseArgentineToCents` (valid & malformed inputs), `maskArgentineInput` (multiple commas, >2 decimals, leading zeros), `formatMoney` (`ARS` and `USD`).
  2. `tests/api.test.ts`: `api` client with mocked `fetch` covering `{ data }` envelope vs. `direct` mode (`/resumen/:id`), `ApiError` / `NetworkError` / `ParsingError` mapping, query string filtering, and missing `EXPO_PUBLIC_API_URL` error.
  3. `tests/useFinanceStore.test.ts`: `parseUiId` (`g-`, `a-`, `i-db-`, `i-`), `getCategoriaIdByKey` / `getCategoriaKeyById`, selectors (`selectBalance`, `selectUltimas5`, `selectGastosPorCategoria`, `selectMostFrequentCategory`), and `fetchDatos` / `addTransaccion` / `deleteTransaccion` against mocked `api`.
- Wire `npm test` (`jest`), `make test` (`jest --ci`), and `make test-diff` (`jest --ci --onlyChanged --passWithNoTests`) in `Makefile`, and update `AGENTS.md` command table.

### Out of Scope
- Fixing store bugs (non-atomic type change, hardcoded categories, `id: 0` fallback) — covered by `store-reliability-refactor` after these characterization tests lock current behavior.
- Maestro E2E suite wiring (`make e2e`) and GitHub Actions CI workflows (P0.3 `ci-devsecops-pipelines`, Tier 3).

## 2. Acceptance Criteria

- **S1 — Full Suite Passes Deterministically:**
  - *Given* `jest-expo` and `@testing-library/react-native` configured,
  - *When* running `make test`,
  - *Then* all tests under `tests/` execute without network access and exit with code `0`.

- **S2 — Core Client Logic Protected:**
  - *Given* `tests/currency.test.ts`, `tests/api.test.ts`, and `tests/useFinanceStore.test.ts`,
  - *When* `make test` runs,
  - *Then* assertions verify Argentine currency formatting/parsing edge cases, HTTP error classification, UI ID parsing, and Zustand store state updates.

- **S3 — Targeted Diff Tests Wired:**
  - *Given* the updated `Makefile`,
  - *When* running `make test-diff`,
  - *Then* Jest runs changed tests cleanly (with `--passWithNoTests`) and exits with code `0`.

- **S4 — Existing Quality Gates Preserved:**
  - *Given* all new test files and config,
  - *When* running `make fmt && make lint && make doctor`,
  - *Then* all three commands exit with code `0`.

## 3. Risks & Mitigations

- **React 19 + Expo 54 Jest compatibility:** Pin `jest-expo@~54.0.18` and verify `make test` runs cleanly under Node `v22` without ESM transform issues.
- **No production code changes:** Characterization tests document existing behavior; any bugs remain tracked in `docs/reverse-spec-report.md` for dedicated fix specs.
