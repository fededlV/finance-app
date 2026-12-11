# Tasks: Dependency Security Update (`finance-app`)

- **Spec:** `specs/deps-security-update/spec.md`
- **Risk Tier:** Tier 2
- **Branch:** `chore/deps-security-update` (from `main`, after human `Status: Approved`)

## Task 1 — Apply non-breaking audit fixes & direct `zod` bump
- **Scope:**
  - Bump `zod` to `^4.6.7` in `package.json`.
  - Run `npm audit fix --omit=dev` (without `--force`) to resolve the 15 non-breaking vulnerable packages (66 GHSAs, incl. all 3 critical).
- **Verification:** `make fmt && make lint && make test && make build`
- **Commit:** `chore(deps): apply non-breaking npm audit fixes and bump zod` (`<= 400` authored lines; lockfile generated)

## Task 2 — Apply targeted `overrides` (`postcss`, test `decode-uri-component`) & clean SCA baseline
- **Scope:**
  - Add `overrides.postcss: "^8.5.34"` in `package.json`.
  - Test `overrides["decode-uri-component"]: "^0.5.1"` against `make test` and `make build`; keep if CJS/Metro-compatible, otherwise revert that single override per fallback rule.
  - Regenerate `package-lock.json` and update `.github/sca-baseline.json` to match exact remaining advisories (target: `[]`).
- **Verification:** `make fmt && make lint && make test && make scan && make build`
- **Commit:** `chore(deps): override patched transitive deps and clear SCA baseline`

## Task 3 — Independent Read-Only Verification & Handoff
- **Scope:**
  - Run full parent verification (`make fmt`, `make lint`, `make test`, `make scan`, `make build`, `npm audit --omit=dev --audit-level=high`).
  - Run read-only review (`adversarial-verifier` / `jd-judge-*`) on the diff + evidence.
  - Record evidence in `specs/deps-security-update/handoff.md`.
- **Verification:** Clean review + all gates exit `0`.
