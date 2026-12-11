# Tasks: Store & API Client Reliability Refactor (`finance-app`)

- **Spec:** `specs/store-reliability-refactor/spec.md`
- **Risk Tier:** Tier 2
- **Branch:** `refactor/store-reliability` (from `main`, after human `Status: Approved`)

## Task 1 — API client hardening, `getCategorias`, strict types, & tests
- **Scope:**
  - Add `Categoria` interface in `src/types/finance.ts`.
  - In `src/services/api.ts`:
    - Add `api.getCategorias()`.
    - Remove fake `id: 0` fallback in `normalizePeriodo` (throw `ParsingError` on null/missing/invalid `id <= 0`).
    - Gate `ngrok-skip-browser-warning` header behind `__DEV__ && /\bngrok\b/i.test(baseUrl)`.
    - Eliminate all `any` types (`getComparativa(): Promise<ResumenComparativa>`, `actualizarPeriodo`, `getIngresos`, `exportarPeriodoExcel`).
  - Update & expand `tests/api.test.ts` covering `getCategorias`, `normalizePeriodo` rejection, and `ngrok` header absence.
- **Verification:** `make fmt && make lint && make test`
- **Commit:** `refactor(api): add getCategorias, fail loudly on invalid periodo, and remove any/ngrok header` (`<= 400` lines)

## Task 2 — Store reliability refactor (dynamic categories, safe type-change, fail-loudly) & UI wiring
- **Scope:**
  - In `src/store/useFinanceStore.ts`:
    - Load `categorias` via `api.getCategorias()` in `fetchDatos`.
    - Replace hardcoded category maps with dynamic lookup helpers supporting all backend categories (including ID `6` `Indumentaria`).
    - Remove `404 -> id: 0` fallback in `fetchDatos`.
    - Refactor `updateTransaccion` type-change to Create-before-Delete with best-effort rollback on delete failure.
    - Replace `'2026-05-01'` fallback date with `${anio}-${mes}-01`.
    - Eliminate all `any` types in `FinanceState`, actions, and local variables.
  - Update UI consumers (`app/agregar-transaccion.tsx`, `app/editar-transaccion.tsx`, `app/(tabs)/transacciones.tsx`, `app/(tabs)/resumen.tsx`, `src/components/ui/TransaccionItem.tsx`) to consume dynamic `categorias` from `useFinanceStore`.
  - Add required custom category input (`nota`) when category `"Otros"` is selected in `agregar-transaccion.tsx` and `editar-transaccion.tsx`, propagate `nota` in `Transaccion`, clear `nota` to `null` when switching away from `"Otros"`, and show it in `TransaccionItem`.
  - Update & expand `tests/useFinanceStore.test.ts` (and helper/validation tests) covering S1, S1b, S2, S3, S5.
- **Verification:** `make fmt && make lint && make test && make scan && make build`
- **Commit:** `refactor(store): use dynamic categories, safe type-change edits, and remove id:0 fallback` (`<= 400` lines)

## Task 3 — Independent Read-Only Verification & Handoff
- **Scope:**
  - Run full parent verification (`make fmt`, `make lint`, `make test`, `make scan`, `make build`).
  - Run read-only review (`jd-judge-a`) on the diff + verification evidence.
  - Record evidence in `specs/store-reliability-refactor/handoff.md`.
- **Verification:** Clean review + all gates exit `0`.
