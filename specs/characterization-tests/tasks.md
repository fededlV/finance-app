# Tasks: `characterization-tests` (`finance-app`)

> Vertical, reviewable slices (`<= 400` authored changed lines per commit). Wait for `spec.md` `Status: Approved` before executing.

## Task 1 — Configure Jest + `jest-expo` + RNTL & Makefile
- **Risk Tier:** Tier 2
- **Files:** `package.json`, `package-lock.json`, `jest.config.js`, `Makefile`, `AGENTS.md`, `.oxlintrc.json` (add `jest: true` env if needed)
- **Steps:**
  1. Install `jest`, `jest-expo@~54.0.18`, `@testing-library/react-native`, and `@types/jest` as `devDependencies`.
  2. Create `jest.config.js` with `preset: 'jest-expo'` and `testMatch: ['<rootDir>/tests/**/*.test.(ts|tsx)']`.
  3. Add `test` and `test:diff` scripts to `package.json`; wire `make test` and `make test-diff` in `Makefile`; update `AGENTS.md`.
- **Verification:** `npx jest --version` and `make test-diff` succeed.

## Task 2 — Author characterization tests (`currency`, `api`, `useFinanceStore`)
- **Risk Tier:** Tier 2
- **Files:** `tests/currency.test.ts`, `tests/api.test.ts`, `tests/useFinanceStore.test.ts`
- **Steps:**
  1. Write `tests/currency.test.ts` covering integer-cent conversion, formatting, parsing, and input masking.
  2. Write `tests/api.test.ts` covering fetch envelopes, error classes, query strings, and missing base URL.
  3. Write `tests/useFinanceStore.test.ts` covering ID parsing, category helpers, selectors, and store actions with mocked `api`.
  4. Run `make fmt-fix && make fmt && make lint && make test && make test-diff && make doctor`.
- **Verification:** All commands exit `0`.

## Task 3 — Independent Read-Only Verification
- **Risk Tier:** Tier 2
- **Steps:**
  1. Parent runs `make fmt`, `make lint`, `make test`, `make test-diff`, `make doctor`.
  2. Hand evidence + diff to read-only verifier (`jd-judge-a`) to confirm non-tautological assertions and all `S1–S4` criteria met.
