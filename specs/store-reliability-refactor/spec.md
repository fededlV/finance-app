# Spec: Store & API Client Reliability Refactor (`finance-app`)

- **Change:** `store-reliability-refactor` (P0.5)
- **Status:** Approved
- **Risk Tier:** Tier 2 (Feature — refactors API client, Zustand store, category resolution, and edit data-safety; zero Tier 3 High-Risk Surfaces touched)
- **Date:** `2026-12-11`

## 1. Goal & Scope

Eliminate data-loss, silent-fallback, hardcoded-category, and type-safety defects in `finance-app`'s data layer (`src/services/api.ts`, `src/store/useFinanceStore.ts`, `src/types/finance.ts`, and dependent UI screens) while staying aligned with `finance-api`'s fail-loudly contract (`periodo-actual-fail-loudly`).

### In Scope
1. **Dynamic Categories from `GET /categorias`:**
   - Add `Categoria` interface (`id: number; nombre: string; icono: string; color: string`) to `src/types/finance.ts`.
   - Add `api.getCategorias(): Promise<Categoria[]>` to `src/services/api.ts` (consuming `GET /categorias` standard `{ data }` envelope).
   - Store `categorias: Categoria[]` in `useFinanceStore`, fetched during `fetchDatos` (with graceful fallback to an empty list or existing cached categories if `/categorias` fails transiently? No: fetch in `Promise.all` with `getPeriodos` / transactions so all DB categories — including ID `6` `Indumentaria` — are available in the store).
   - Replace hardcoded `getCategoriaIdByKey` / `getCategoriaKeyById` tables (which skipped ID `6`) with dynamic helpers operating on `categorias: Categoria[]` (normalized slug/key derivation from `nombre` or direct `categoria_id` resolution, preserving `'ahorro'` and `'trabajo'` virtual categories for savings/incomes and graceful fallback when `categorias` is empty).
   - Update UI consumers (`app/agregar-transaccion.tsx`, `app/editar-transaccion.tsx`, `app/(tabs)/transacciones.tsx`, `app/(tabs)/resumen.tsx`, `src/components/ui/TransaccionItem.tsx`) to read dynamic categories from `useFinanceStore` (falling back to static UI metadata only before first load or for virtual categories `'ahorro'` / `'trabajo'`).
   - **Custom category input for `"Otros"`:**
     - Add `nota?: string | null` to the UI `Transaccion` interface (`src/types/index.ts`) and map `g.nota ?? null` in `useFinanceStore.fetchDatos`.
     - In `app/agregar-transaccion.tsx` and `app/editar-transaccion.tsx`: when `tipo === 'gasto'` and the selected category is `"Otros"`, render a required `TextInput` (`Especificar categoría`) so the user can enter the movement's custom category.
     - Block submission with a clear validation `Alert` if `"Otros"` is selected and the custom category input is empty/whitespace.
     - Persist the trimmed custom category string in `gasto.nota` (`POST /gastos` / `PATCH /gastos/:id`); when switching away from `"Otros"` during edit, clear `nota` to `null`.
     - Display the custom category (`transaccion.nota`) alongside the date/subtitle in `TransaccionItem` when present on `"Otros"` expenses, and pre-populate the input when opening `editar-transaccion.tsx`.
2. **Remove Fake `id: 0` Period Fallback:**
   - In `src/services/api.ts`: `normalizePeriodo` throws `ParsingError('La respuesta no contiene un período válido.')` if `periodo` is null/undefined or `periodo.id <= 0`, instead of fabricating `{ id: 0, ... }`.
   - In `src/store/useFinanceStore.ts`: Remove the `404 -> id: 0` synthesis and `activePeriodId === 0` short-circuit in `fetchDatos`; let API errors populate `state.error` cleanly with `isLoading: false`.
3. **Safe Type-Change Edits (Prevent Data Loss):**
   - In `src/store/useFinanceStore.ts` (`updateTransaccion`): When `oldTipo !== updates.tipo`:
     - Verify `currentPeriodId` exists before mutating anything (throw if missing).
     - Execute **Create-before-Delete**: call `crearGasto` / `crearAhorro` / `crearIngreso` FIRST.
     - If creation fails, do **not** delete the original record and rethrow the error (zero data loss).
     - Only after creation succeeds, delete the original record (`eliminarGasto` / `eliminarAhorro` / `eliminarIngreso`).
     - If deletion of the original record fails after creation succeeded, attempt best-effort rollback by deleting the newly created record before rethrowing the error.
4. **Remove Unconditional `ngrok` Dev Header:**
   - In `src/services/api.ts` (`request` and `exportarPeriodoExcel`): Do not send `'ngrok-skip-browser-warning': 'true'` on production/non-ngrok requests. Only attach it when `__DEV__` is truthy AND the API base URL targets an `ngrok` host (`/\bngrok\b/i.test(baseUrl)`).
5. **Remove Hardcoded Fallback Date `'2026-05-01'`:**
   - In `src/store/useFinanceStore.ts`: Derive the fallback date for the virtual initial-balance transaction from the active period (`${currentPeriod.anio}-${String(currentPeriod.mes).padStart(2, '0')}-01`) when `currentPeriod.created_at` is absent.
6. **Eliminate `any` Types in Data Layer:**
   - Replace all `any` annotations in `src/services/api.ts` and `src/store/useFinanceStore.ts` with strict domain types (`ResumenComparativa`, `CrearGastoInput`, `CrearAhorroInput`, `CrearIngresoInput`, `ActualizarPeriodoInput`, `GetIngresosFiltros`, `unknown` for untyped JSON error bodies, typed action payloads).
7. **Automated Tests (`tests/api.test.ts` & `tests/useFinanceStore.test.ts`):**
   - Add/update tests covering every requirement above (S1–S6).

### Out of Scope
- Authentication, `expo-secure-store`, biometric lock, privacy mode, or removing tracked `.env.*` files (`mobile-auth-security-privacy`, Tier 3).
- Adding/editing backend category endpoints (`GET /categorias` already exists in `finance-api`).
- Visual redesign of screens beyond wiring dynamic categories.

## 2. Acceptance Criteria

- **S1 — Dynamic Categories Include All Backend Categories (Including ID 6):**
  - *Given* `GET /categorias` returns the 8 backend categories (including `{ id: 6, nombre: 'Indumentaria', icono: 'shirt', color: '#EC4899' }`),
  - *When* `fetchDatos()` completes,
  - *Then* `state.categorias` holds all 8 categories, expenses with `categoria_id: 6` map to `'indumentaria'` (not `'otro'`), and `resolveCategoriaId('indumentaria', categorias)` returns `6`.

- **S1b — Custom Category Field Required for `"Otros"`:**
  - *Given* a user creating or editing a `gasto` with category `"Otros"`,
  - *When* the custom category input is blank/whitespace,
  - *Then* submission is blocked with a validation alert and no API request is sent.
  - *When* the user enters a non-empty custom category (e.g., `"Mascotas"`),
  - *Then* the payload sends `categoria_id` for `"Otros"` and `nota: "Mascotas"`, and `fetchDatos()` preserves `nota` on the resulting UI `Transaccion`.
  - *When* editing an `"Otros"` expense and changing its category to another category (e.g., `"Transporte"`),
  - *Then* `nota` is cleared to `null`.

- **S2 — No Fake `id: 0` Period Synthesis:**
  - *Given* `GET /periodos/actual` returns `404` or `500`, OR `normalizePeriodo` receives `null`/`undefined`/`{ id: 0 }`,
  - *When* `api.getPeriodoActual()` or `fetchDatos()` runs,
  - *Then* `api.getPeriodoActual()` rejects with `ApiError` / `ParsingError`, and `fetchDatos()` sets `state.error` (non-null) with `state.periodo === null` (never `{ id: 0 }`).

- **S3 — Safe Type-Change Edit (Create-Before-Delete + Rollback):**
  - *Given* an existing `gasto` (`g-10`) being edited into an `ingreso`,
  - *When* `crearIngreso` fails,
  - *Then* `eliminarGasto` is **never** called and the error is rethrown.
  - *When* `crearIngreso` succeeds (returning `id: 55`) and `eliminarGasto(10)` succeeds,
  - *Then* `crearIngreso` was called **before** `eliminarGasto(10)` and `fetchDatos` reloads the period.
  - *When* `crearIngreso` succeeds (returning `id: 55`) and `eliminarGasto(10)` fails,
  - *Then* rollback calls `eliminarIngreso(55)` before rethrowing the error.

- **S4 — No `ngrok` Header on Non-ngrok / Production Requests:**
  - *Given* `EXPO_PUBLIC_API_URL=https://api.example.com`,
  - *When* calling `api.getPeriodos()` or `api.exportarPeriodoExcel(1)`,
  - *Then* the `fetch` request headers do **not** contain `ngrok-skip-browser-warning`.

- **S5 — Dynamic Initial-Balance Date Fallback & Zero `any` in Data Layer:**
  - *Given* a period `{ id: 5, mes: 12, anio: 2026 }` without `created_at`,
  - *When* `fetchDatos()` builds the virtual initial-balance transaction,
  - *Then* its `fecha` is `'2026-12-01'` (never `'2026-05-01'`).
  - *And* `src/services/api.ts` and `src/store/useFinanceStore.ts` contain zero explicit `any` types.

- **S6 — Full Local Quality & Dry-Run Bundle Gate:**
  - *Given* the completed changes,
  - *When* running `make fmt && make lint && make test && make scan && make build`,
  - *Then* all commands exit `0` with zero errors and a valid `.expo/dry-run` Android bundle.

## 3. Risks & Mitigations

- **Ionicons icon names from backend DB:** Backend `categorias` rows use valid Ionicons names (`cart`, `car`, `heart`, `game-controller`, `flash`, `shirt`, `book`, `ellipsis-horizontal`). UI components will validate/fallback to `'ellipsis-horizontal'` if an unknown icon name ever arrives.
- **Backward compatibility of helper exports:** Keep exported category helper functions in `useFinanceStore.ts` clean and typed so existing UI imports and tests stay straightforward to read and maintain.
- **Rollback failure during type-change edit:** Wrap rollback `eliminar*` in `try/catch` so the original deletion error is always surfaced cleanly even if rollback also fails.
