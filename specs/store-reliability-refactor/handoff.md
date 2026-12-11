# Handoff: `store-reliability-refactor` (`finance-app`)

- **Current Phase:** Completed & Locally Verified (`2026-12-11`)
- **Risk Tier:** Tier 2 (Feature)
- **Author Vendor:** Antigravity / Gemini
- **Reviewer:** `jd-judge-a` (Read-Only Diff Reviewer)

## Summary of Changes
- Added `Categoria` domain model and `api.getCategorias()` (`GET /categorias`), loading dynamic categories (including ID `6` `Indumentaria`) into `useFinanceStore` and wiring all category UI consumers with runtime `Ionicons.glyphMap` validation (`'ellipsis-horizontal'` fallback).
- Added required custom category input (`Especificar categoría *`) when category `"Otros"` is selected in `agregar-transaccion.tsx` and `editar-transaccion.tsx`, persisted in `gasto.nota`, preserved on non-`"Otros"` edits, cleared to `null` when switching away from `"Otros"`, and displayed in `TransaccionItem`.
- Removed fake `id: 0` period synthesis in `normalizePeriodo` (throws `ParsingError`) and `fetchDatos` (propagates error to `state.error`).
- Refactored `updateTransaccion` type-change to **Create-before-Delete** with best-effort rollback on delete failure, preventing data loss.
- Gated `ngrok-skip-browser-warning` header behind `__DEV__ && /\bngrok\b/i.test(baseUrl)`, replaced hardcoded `'2026-05-01'` fallback date with `${anio}-${mes}-01`, and removed all `any` types in `src/services/api.ts` and `src/store/useFinanceStore.ts`.

## Verification Evidence
- `make fmt` → PASS (`oxfmt --check`, 37 files, exit 0)
- `make lint` → PASS (`oxlint` 0 errors + `tsc --noEmit`, exit 0)
- `make test` → PASS (`3 test suites passed, 29 tests passed`)
- `make scan` → PASS (`total_high_critical: 24`, `baseline_count: 24`, `unlisted: []`, `expired: []`)
- `make build` → PASS (`expo export --platform android --output-dir .expo/dry-run`, valid `.hbc` bundle 5.64 MB)
- Read-only review (`jd-judge-a`, `c6d3f2f1-1e20-4274-ab5a-a2e60cc5d414`) → Caught 1 Critical (`editar-transaccion.tsx` `handleSelectTipo` virtual category reset), 2 Warnings (`resolveGastoNota` preserving non-`"Otros"` `nota` + runtime `Ionicons.glyphMap` check), and 1 Suggestion (additional tests for `exportarPeriodoExcel` header & type-change happy path). All 4 remediated and re-verified.

## Delegation Sessions

| Task | Agent | Model | Session ID | Worktree | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T3 | jd-judge-a | inherit | c6d3f2f1-1e20-4274-ab5a-a2e60cc5d414 | - | 2026-12-11 |

## Prompt Versions

| Task | Prompt ID | Version | Notes |
| :--- | :--- | :--- | :--- |
| T3 | read-only diff review | - | 4 findings caught, all 4 remediated and re-verified |
