# Error & Resolution Log

Track non-trivial build, CI/CD pipeline, infrastructure, runtime, or environment errors encountered during development and how they were resolved.

> **Security Hygiene:** Never paste literal API keys, tokens, passwords, private keys, or raw PII into this log. Redact values before recording.

---

## Summary Index

| ID | Date | Area | Symptom | Root Cause | Resolution | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ERR-001` | `2026-12-22` | `app` | Análisis crashed on Web when it had data | `victory-native` draws with Skia, and the Web app never loads CanvasKit | SVG charts on Web | `Resolved` |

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
