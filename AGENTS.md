# Project Agent Rules (`AGENTS.md`)

> Single source of project-specific commands, high-risk surfaces, architecture layout, and agent boundaries for **AI-Workflow**.

## Commands

Unified 10-verb Command Contract (`just` primary, `make` fallback — local, hooks, and CI run the exact same verbs):

| Verb | Purpose | Command | Status |
| :--- | :--- | :--- | :--- |
| `setup` | Install deps / bootstrap local dev env | `make setup` | Wired (`npm ci`) |
| `lint` | Static analysis & style checks | `make lint` | Wired (`oxlint` + `tsc --noEmit`) |
| `fmt` | Format check (`fmt-fix` to auto-format) | `make fmt` | Wired (`oxfmt --check`; `make fmt-fix` runs `oxfmt --write`) |
| `test` | Full automated test suite | `make test` | Wired (`jest --ci` with `jest-expo` + RNTL) |
| `test-diff` | Fast targeted tests + diff coverage/mutation | `make test-diff` | Wired (`jest --ci --onlyChanged --passWithNoTests`) |
| `build` | Compile / bundle / build artifacts | `make build` | Wired (`expo export --platform android --platform web --output-dir .expo/dry-run`, offline dry-run) |
| `scan` | Local DevSecOps checks (SCA) | `make scan` | Wired (`./scripts/sca-gate.sh` against `.github/sca-baseline.json`; CI adds Gitleaks + CodeQL) |
| `e2e` | End-to-end / browser / integration suite | `make e2e` | **TODO** — no E2E runner wired |
| `release` | Dry-run / package release (human-authorized) | `make release` | **TODO** — pending release pipeline |
| `doctor` | Project-level environment & contract check | `make doctor` | Wired (Node + Expo + `ai-workflow doctor`) |

## High-Risk Surfaces

Touching **any** path or domain below automatically classifies the change as **Tier 3 (Critical)**:

```globs
**/auth/**
**/migrations/**
**/db/*.sql
**/db/schema.*
**/*schema*.sql
**/seed.sql
**/wrangler.toml
**/wrangler.json
**/wrangler.jsonc
**/serverless.*
**/vercel.json
**/sst.config.*
**/samconfig.toml
.github/workflows/**
.gitlab-ci.yml
Dockerfile*
infra/**
terraform/**
k8s/**
helm/**
```

- Authentication, authorization, permissions, credentials, and secrets handling
- Database migrations, schema changes, or destructive data transformations
- Public API contracts, external webhooks, or shared configuration schemas
- CI/CD pipelines, deployment manifests, installers, and runtime environment scripts

## Structure

- `src/`: Application source code
- `tests/`: Automated test suites
- `.github/workflows/`: GitHub Actions CI (`ci.yml`: fmt, lint, test, Expo dry-run bundle, baseline-gated SCA) and DevSecOps (`security.yml`: Gitleaks CLI + CodeQL SAST), plus `.github/dependabot.yml` (`github-actions`)
- `specs/`: Change specifications (`specs/<change>/{spec.md,tasks.md,handoff.md}`)
- `docs/adr/`: Architectural Decision Records (`NNNN-<slug>.md`)
- `GLOSSARY.md`: Project ubiquitous domain language

## Boundaries

- **Always:**
  - Triage every change into `Tier 1 | Tier 2 | Tier 3` using `## High-Risk Surfaces`.
  - Require `specs/<change>/spec.md` with `Status: Approved` before executing Tier 2/3 implementation tasks.
  - Keep work-unit commits reviewable (`<= 400` authored changed lines) with Conventional Commits.
  - When this repo tracks `docs/error-log.md` (or `ERRORES.md`), append an entry after resolving any non-trivial build, pipeline, infra, or runtime failure (root cause, fix, prevention; omit secrets/PII).
- **Ask First:**
  - Destructive database operations, production deployments, or external publishing (`git push`, PR creation, releases).
  - Modifying security/permission configs or shared environment state.
- **Never:**
  - Allow a reviewer/verifier subagent (`adversarial-verifier`) to edit source files.
  - Pass `--dangerously-skip-permissions` or `--yolo` to delegated CLI runs.
  - Commit secrets, tokens, or unverified test claims.
