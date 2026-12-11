# Spec: CI & DevSecOps Pipelines (`finance-app`)

- **Change:** `ci-devsecops-pipelines`
- **Status:** Approved
- **Risk Tier:** Tier 3 (Critical — touches High-Risk Surface `.github/workflows/**`)
- **Date:** `2026-12-11`

## 1. Goal & Scope

Establish automated GitHub Actions CI and DevSecOps security pipelines for `finance-app` so every push and pull request targeting `main` is verified through the unified `Makefile` command contract (`fmt`, `lint`, `test`, dry-run `build`, `scan`) alongside secret scanning (Gitleaks CLI) and SAST (CodeQL), without requiring EAS credentials, native Android/iOS toolchains, or production deployments.

> **Governance note:** Workflow checks are advisory on GitHub until the repository owner enables branch protection required checks and `sha_pinning_required` (human `Ask First` security settings, out of scope for this change).

### In Scope
- Wire `make build` in `Makefile` to a deterministic offline dry-run Metro/Expo bundle export (`rm -rf .expo/dry-run && EXPO_NO_TELEMETRY=1 EXPO_PUBLIC_API_URL=https://example.invalid npx --no-install expo export --platform android --output-dir .expo/dry-run`) so it does not silently depend on tracked `.env.production`. `.expo/` is already gitignored. Update `AGENTS.md` (`build` → Wired, `scan` description accurate to SCA).
- Add `.github/workflows/ci.yml` triggered on `push` (`main`), `pull_request` (`main`), and `workflow_dispatch`:
  - Top-level least-privilege `permissions: contents: read` and PR `concurrency` cancellation (`cancel-in-progress: ${{ github.event_name == 'pull_request' }}`).
  - Node.js `'22.x'` (`actions/setup-node` with `cache: 'npm'`) and `actions/checkout` with `persist-credentials: false`.
  - Explicit `timeout-minutes` on every job (`15` for `quality`, `build-dry-run`, and `sca`).
  - **`quality` job:** Runs `make setup` (`npm ci`), `make fmt` (`oxfmt --check`), `make lint` (`oxlint` + `tsc --noEmit`), and `make test` (`jest --ci`).
  - **`build-dry-run` job:** Runs `make setup` and `make build` with `EXPO_NO_TELEMETRY: "1"` and `EXPO_PUBLIC_API_URL: "https://example.invalid"`, asserting the exported Android bundle exists under `.expo/dry-run` without EAS secrets or native SDKs.
  - **`sca` job (Baseline-Gated):** Commits `.github/sca-baseline.json` listing the exact pre-existing production high/critical GHSA IDs (`69` unique GHSAs: `66` high, `3` critical across `17` packages / `47` package-level advisories via `npm audit --omit=dev` as of `2026-12-11`), each with an `expires` date (`2027-01-31` pending P0.4 dependency upgrades). Both `make scan` and CI `sca` invoke `scripts/sca-gate.sh` (without running `npm ci` install scripts in CI), validating non-empty JSON and **failing (`exit != 0`) on empty/malformed output, any unlisted high/critical GHSA, or any expired baseline entry**, and writing a summary table to `$GITHUB_STEP_SUMMARY` in an `if: always()` step.
- Add `.github/workflows/security.yml` triggered on `push` (`main`), `pull_request` (`main`), weekly `schedule` (`0 6 * * 1`), and `workflow_dispatch`:
  - Top-level `permissions: contents: read` and `concurrency` group (`cancel-in-progress: ${{ github.event_name == 'pull_request' }}`).
  - **`secret-scan` job (Gitleaks CLI, `timeout-minutes: 15`):** Checks out full history (`fetch-depth: 0`, `persist-credentials: false`), downloads a pinned Gitleaks release tarball verified via `sha256sum -c`, and runs `gitleaks git --redact --exit-code 1` across history and working tree. Requires zero `GITHUB_TOKEN` or PR write permissions.
  - **`codeql` job (SAST, `timeout-minutes: 20`):** Scoped job `permissions: actions: read, contents: read, security-events: write`. Runs `github/codeql-action/init` (`languages: ['javascript-typescript']`, `build-mode: none`, `queries: security-extended`) and `github/codeql-action/analyze` pinned to v4 full commit SHAs. Precondition: GitHub CodeQL default setup remains `not-configured`.
- Add `.github/dependabot.yml` scoped exclusively to `package-ecosystem: "github-actions"` (weekly schedule) so pinned action SHAs receive automated update PRs.
- Supply-chain hardening across all workflows:
  - Pin every third-party `uses:` reference to a **full 40-character commit SHA** with an inline version comment (e.g. `# v4.2.2`), verified against upstream tags via `gh api`.
  - No `pull_request_target`, no `write-all` permissions, no secrets referenced in PR workflows, no `${{ github.event.* }}` interpolated inside `run:` blocks.
- Document CI workflows in `AGENTS.md`.

### Out of Scope
- EAS Build / OTA update deployment (`eas build`, `eas update`) and Maestro E2E runner (`make e2e`) — remain separate specs / human-authorized release flows.
- Enabling GitHub branch protection, required status checks, or repo-level `sha_pinning_required` (human `Ask First` repository security configuration).
- Remediating pre-existing `npm audit` advisories and removing tracked `.env.development` / `.env.production` files — tracked in P0.4 (`mobile-auth-security-privacy` / dependency upgrades).
- Modifying application source (`app/**`, `src/**`) or Expo runtime config (`app.json`, `eas.json`).

## 2. Acceptance Criteria

- **S1 — Quality & Dry-Run Bundle Pipeline Parity:**
  - *Given* `Makefile` with `build` wired to the offline `expo export` dry-run and `.github/workflows/ci.yml` configured with Node `'22.x'`,
  - *When* running `make fmt && make lint && make test && make build` locally and in GitHub Actions on a PR,
  - *Then* all commands exit `0` without EAS credentials, an Android JS bundle exists under `.expo/dry-run`, and `git status --porcelain` remains empty afterwards.

- **S2 — Baseline-Gated SCA Blocks New or Expired Vulnerabilities:**
  - *Given* `.github/sca-baseline.json` and the `sca` job in `.github/workflows/ci.yml`,
  - *When* tested against (a) current `npm audit --omit=dev --json` and (b) a synthetic audit JSON containing an unlisted GHSA or an expired baseline entry,
  - *Then* (a) exits `0` and writes a summary table via an `if: always()` step to `$GITHUB_STEP_SUMMARY`, while (b) exits non-zero.

- **S3 — Secret Scanning (Gitleaks CLI) Enforced with Negative Proof:**
  - *Given* `.github/workflows/security.yml` using the SHA-256-verified Gitleaks CLI binary with `fetch-depth: 0`,
  - *When* (a) `gitleaks git --redact --exit-code 1` runs on this repository's history and (b) `gitleaks dir --no-banner --exit-code 1` runs on a temporary directory outside the repo containing a synthetic fake token,
  - *Then* (a) exits `0` and (b) exits `1`.

- **S4 — SAST (CodeQL) Uploads SARIF on PR:**
  - *Given* `fededlV/finance-app` is a public repo with CodeQL default setup `not-configured` and `.github/workflows/security.yml` runs `codeql` (`build-mode: none`, `javascript-typescript`, `security-extended`),
  - *When* the human-authorized verification PR runs in GitHub Actions,
  - *Then* the `codeql` job completes with conclusion `success` and `gh api repos/fededlV/finance-app/code-scanning/analyses` confirms SARIF ingestion.

- **S5 — Workflow Supply-Chain & Static Security Audit:**
  - *Given* all YAML files under `.github/workflows/`,
  - *When* validated with:
    1. `go run github.com/rhysd/actionlint/cmd/actionlint@<pinned>` (exit `0`),
    2. `uvx zizmor@<pinned> .github/workflows` (exit `0`, zero script injection / permission / unpinned findings),
    3. SHA-pinning grep (`grep -En 'uses:\s' .github/workflows/*.yml` — every line matches `@[0-9a-f]{40}\s+#\s+v`), and
    4. Upstream tag verification via `gh api repos/<owner>/<repo>/git/ref/tags/<tag>` (dereferencing annotated tags) matching each pinned SHA,
  - *Then* all checks pass, top-level `permissions` is `contents: read`, `persist-credentials: false` is set on every checkout, and zero secrets or `pull_request_target` triggers are referenced.

- **S6 — Zero Application Runtime Regressions:**
  - *Given* the full P0.3 diff,
  - *When* running `git diff --name-only <base>...HEAD -- app src app.json eas.json` and `make fmt && make lint && make test && make build && make doctor` (local-only; `make doctor` is not a CI job),
  - *Then* the diff command prints nothing and all local gates exit with code `0`.

## 3. Risks & Mitigations

- **Tracked `.env.development` and `.env.production` files:** `docs/reverse-spec-report.md` notes these files are currently tracked in Git (scheduled for removal in P0.4 `mobile-auth-security-privacy`). *Mitigation:* Run the pinned Gitleaks CLI scan on full repo history as the first step of Task 2 before authoring `security.yml` to verify zero real findings; also pass explicit `EXPO_PUBLIC_API_URL=https://example.invalid` in `make build` so CI does not depend on `.env.production`.
- **CodeQL & Gitleaks prerequisites (Confirmed):** `fededlV/finance-app` is a **public, personal** GitHub repository with CodeQL default setup `not-configured` — CodeQL SARIF upload works natively without GHAS, and the SHA-256-verified Gitleaks CLI binary requires no `GITHUB_TOKEN` or license.
- **Expo dry-run export environment (To verify in Task 1):** `expo export --platform android --output-dir .expo/dry-run` has not yet been executed locally. *Mitigation:* Execute and record `make build` output and bundle path during Task 1 before committing `.github/workflows/ci.yml`.
- **Pre-existing SCA advisories:** Baseline-gating via `.github/sca-baseline.json` with `expires` dates avoids blocking PRs on known advisories while immediately failing CI on any *new* high/critical advisory or expired exception.
- **Rollback path:** Revert the P0.3 commits with `git revert` and, if needed immediately on GitHub, disable the workflow via `gh workflow disable <workflow-file>`.
