# Error & Resolution Log

Track non-trivial build, CI/CD pipeline, infrastructure, runtime, or environment errors encountered during development and how they were resolved.

> **Security Hygiene:** Never paste literal API keys, tokens, passwords, private keys, or raw PII into this log. Redact values before recording.

---

## Summary Index

| ID | Date | Area | Symptom | Root Cause | Resolution | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ERR-001` | `2026-12-22` | `app` | Análisis crashed on Web when it had data | `victory-native` draws with Skia, and the Web app never loads CanvasKit | SVG charts on Web | `Resolved` |
| `ERR-002` | `2026-12-26` | `ci` | `SAST (CodeQL)` failed on Dependabot PRs #11 and #12 | Each PR updated only one of the two `codeql-action` steps | Dependabot group for `github/codeql-action*` | `Monitoring` |

---

## Entries

### `ERR-001` — `Análisis crashes on Web with data`

- **Date:** `2026-12-22`
- **Area:** `runtime`
- **Context / Symptom:** Opening Análisis on Web with expenses showed a blank app and `ReferenceError: CanvasKit is not defined`. Unit tests passed because they mock `victory-native`.
- **Root Cause:** `victory-native` draws with Skia. On Web, Skia needs the CanvasKit binary (8 MB), which the app never loads.
- **Resolution:** `src/components/features/charts/AnalysisCharts.web.tsx` draws the same charts with `react-native-svg` and Views. Native keeps `victory-native`.
- **Prevention / Follow-up:** `tests/web-charts.test.tsx` fails if the Web charts import `victory-native`. Check screens in a browser with data, not only empty states.
- **Verification:** `npx --no-install jest --ci tests/web-charts` and the browser captures in `specs/pajarito-rebrand-wallets-ui/evidence/`.

### `ERR-002` — `CodeQL fails on split Dependabot updates`

- **Date:** `2026-12-26`
- **Area:** `ci`
- **Context / Symptom:** `SAST (CodeQL)` failed on PRs #11 and #12 with `Loaded a configuration file for version '4.39.6', but running version '4.39.7'`.
- **Root Cause:** `security.yml` uses `github/codeql-action/init` and `github/codeql-action/analyze`, which must run the same version. Dependabot treats them as two dependencies and opened one PR for each.
- **Resolution:** `.github/dependabot.yml` groups `github/codeql-action*`, so one PR updates both steps.
- **Prevention / Follow-up:** Add any new `codeql-action` step under the same group pattern. Confirm that the next Dependabot PR updates both steps, then mark this entry `Resolved`.
- **Verification:** Pending: `SAST (CodeQL)` passes on the first grouped Dependabot PR.
