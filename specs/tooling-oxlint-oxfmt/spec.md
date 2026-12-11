# Spec: Adopt `oxlint` & `oxfmt` and Wire Makefile Tooling (`finance-app`)

- **Change:** `tooling-oxlint-oxfmt`
- **Status:** Approved
- **Risk Tier:** Tier 2 (Feature — adds `devDependencies` to `package.json`; zero High-Risk Surfaces touched)
- **Date:** `2026-12-10`

## 1. Goal & Scope

Establish fast, deterministic linting and formatting in `finance-app` using **Oxc** (`oxlint` + `oxfmt`) instead of ESLint/Prettier, and wire the foundational `Makefile` verbs (`lint`, `fmt`, `fmt-fix`, `scan`, `doctor`) so `finance-app` matches the 10-verb Command Contract alongside `finance-api`.

### In Scope
- Add `oxlint` and `oxfmt` as `devDependencies` in `package.json`.
- Add `.oxlintrc.json` tailored for TypeScript + React Native / Expo (`typescript`, `react`, `import`, `jsx-a11y`, `__DEV__` global, `react/react-in-jsx-scope: off`, ignoring `node_modules/`, `.expo/`, `dist/`, `android/`, `ios/`).
- Add `.oxfmtrc.json` matching `finance-api` style (`singleQuote: true`, `semi: true`, `tabWidth: 2`, `printWidth: 100`, ignoring `node_modules/`, `.expo/`, `dist/`, `android/`, `ios/`, `package-lock.json`).
- Add npm scripts (`lint`, `fmt`, `fmt:check`, `typecheck`) in `package.json`.
- Wire `Makefile` targets:
  - `make lint` → runs `oxlint` and `npm run typecheck` (`tsc --noEmit`).
  - `make fmt` → runs `oxfmt --check`.
  - `make fmt-fix` → runs `oxfmt --write`.
  - `make scan` → runs `npm audit --omit=dev --audit-level=high` (expected to surface existing advisories until dependency remediation spec).
  - `make doctor` → checks `node --version`, `npx --no-install expo --version`, and `ai-workflow doctor`.
- Format existing `app/**` and `src/**` files with `oxfmt` and resolve any `oxlint` correctness errors without changing runtime behavior.
- Update `AGENTS.md` command table to reflect the wired `Makefile` verbs.

### Out of Scope
- Functional refactors (`useFinanceStore`, dynamic categories, `api.ts` cleanup) — covered by P0/P1 specs.
- Resolving existing `npm audit` vulnerabilities — covered by dependency security spec after tests exist.
- GitHub Actions CI/CD workflows (covered by `ci-devsecops-pipelines`, Tier 3).
- Jest + RNTL test runner setup (covered by `characterization-tests`, Tier 2).

## 2. Acceptance Criteria

- **S1 — Clean Lint & Typecheck:**
  - *Given* the repository with `.oxlintrc.json` and `oxlint` installed,
  - *When* running `make lint`,
  - *Then* both `oxlint` and `tsc --noEmit` succeed and `make lint` exits with code `0`.

- **S2 — Format Check Mode (CI-safe):**
  - *Given* the formatted codebase and `.oxfmtrc.json`,
  - *When* running `make fmt`,
  - *Then* `oxfmt --check` reports zero unformatted files and exits with code `0`.

- **S3 — Format Violation Detection & Auto-fix:**
  - *Given* a deliberately misformatted `.tsx` file under `src/` or `app/`,
  - *When* running `make fmt`,
  - *Then* `make fmt` exits with a non-zero code; and after running `make fmt-fix`, `make fmt` exits with code `0`.

- **S4 — Doctor & Scan Contract Wired:**
  - *Given* the updated `Makefile`,
  - *When* running `make doctor`,
  - *Then* it reports Node/Expo versions and exits `0` (treating `ai-workflow doctor` exit `3` as warning-only). `make scan` runs `npm audit --omit=dev --audit-level=high` instead of the `TODO` stub.

- **S5 — Behavior Preservation:**
  - *Given* the diff on `app/**` and `src/**`,
  - *When* inspecting non-whitespace changes,
  - *Then* no navigation routes, store semantics, currency calculations, or API request contracts change behavior.

## 3. Risks & Mitigations

- **React Native JSX / NativeWind rules:** Verify `oxlint` does not flag valid NativeWind `className` props or React 19 JSX transform.
- **Large formatting diff:** Separate tooling config commit from baseline formatting/lint-fix commit for clean code review.
