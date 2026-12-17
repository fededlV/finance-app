# Reverse-Spec Report (In-Progress Onboarding)

- **Repository:** `finance-app` (MisFinanzas Mobile App)
- **Date:** `2026-12-10`
- **Prompt Used:** `architect/reverse-spec@v1` (read-only audit)
- **Scope:** `app/**`, `src/**`, `package.json`, `tsconfig.json`, `app.json`, `eas.json`, `Makefile`, `README.md`.

## 1. Verified Command Contract

| Verb | Verified Command | Evidence (`file:line`) |
| :--- | :--- | :--- |
| `setup` | `npm ci` | `package-lock.json` present; `Makefile:12-13` |
| `lint` | `npm run tsc -- --noEmit` (typecheck only, exits 0; no linter configured) | `package.json:10`, `Makefile:15-16` (`TODO`) |
| `fmt` | **None** — no formatter configured | `Makefile:18-22` (`TODO`) |
| `test` | **None** — no test runner, no test files | `package.json:5-11`, `Makefile:24-25` (`TODO`) |
| `build` | **None** wired in `Makefile` (`eas.json` defines `development`, `preview`, `production` Android APK) | `eas.json:6-20`, `Makefile:30-31` (`TODO`) |
| `scan` | **None** wired in `Makefile` | `Makefile:33-34` (`TODO`) |
| `e2e` | **None** wired in `Makefile` (`e2e/` directory exists from onboarding) | `Makefile:36-37` (`TODO`) |

## 2. Reconstructed Architecture & Retroactive ADRs

- **ADR-R1 — Expo SDK 54 + React Native 0.81 + Expo Router 6.** File-based routing under `app/` (`(tabs)/` for Dashboard, Transacciones, Resumen, Configuración; stack screens for `agregar-transaccion` and `editar-transaccion`). Evidence: `package.json:15-25`, `app.json:31-33`.
- **ADR-R2 — NativeWind v4 + Victory Native XL (Skia).** Tailwind styling via `nativewind` and hardware-accelerated charts via `victory-native` + `@shopify/react-native-skia`. Evidence: `package.json:14,22,35`.
- **ADR-R3 — Zustand 5 global store backed by REST API.** Single store `useFinanceStore` fetches periods, summary, comparison, expenses, savings, and incomes via `src/services/api.ts`, normalizing records into a unified UI `Transaccion[]` list with prefixed string IDs (`g-`, `a-`, `i-db-`, `i-`). Evidence: `src/store/useFinanceStore.ts:65-76,89-228`.
- **ADR-R4 — Money stored and exchanged as integer cents.** `src/utils/currency.ts` formats and parses Argentine locale strings (`4.320,50` ↔ `432050`) with `MONEY_FACTOR = 100`. Evidence: `src/utils/currency.ts:8-55`.
- **ADR-R5 — No client authentication or secure storage.** `api.ts` sends unauthenticated requests using `EXPO_PUBLIC_API_URL`; `expo-secure-store` and `expo-local-authentication` are not installed. Evidence: `package.json:12-38`, `src/services/api.ts:168-186`.

## 3. Doc-vs-Code Discrepancies & Quality Gaps

| Area | Documented Behavior | Actual Code Behavior (`file:line`) | Risk |
| :--- | :--- | :--- | :--- |
| Security & Auth | — (not documented) | No auth headers, no biometric lock, no `expo-secure-store`, no privacy mode. `.env.development` and `.env.production` are tracked in Git. | **Resolved — P1.2 + P1.3** (Auth client, `expo-secure-store`/web `sessionStorage`, `.env.*` untracked; opt-in biometric lock on iOS/Android and Privacy Mode on all platforms, see ADR 0002) |
| Non-atomic type change | Unified edit form (`README.md:58`) | Changing a transaction's `tipo` executes `DELETE` followed by `POST` (`src/store/useFinanceStore.ts:291-313`). If `POST` fails, the original record is permanently lost. | **High** |
| Fake period fallback | — | `normalizePeriodo` (`src/services/api.ts:210-218`) and `fetchDatos` (`src/store/useFinanceStore.ts:111-124`) synthesize a fake period `id: 0` on missing/404 responses. | **Med** |
| Hardcoded categories | Dynamic backend categories | Category IDs are hardcoded in `getCategoriaIdByKey` / `getCategoriaKeyById` (`src/store/useFinanceStore.ts:38-63`), skipping ID `6` and ignoring `GET /categorias`. | **Med** |
| Dev header in prod | — | `'ngrok-skip-browser-warning': 'true'` is sent on every API request including production (`src/services/api.ts:180,541`). | **Low** |
| Hardcoded fallback date | — | Virtual initial-balance transaction falls back to `'2026-05-01'` when `created_at` is absent (`src/store/useFinanceStore.ts:204`). | **Low** |
| Unused helpers & `any` | Strict TypeScript (`README.md:17`) | `toCents`/`fromCents` duplicated and unused in `src/services/api.ts:114-115`; multiple `any` types in `api.ts` and `useFinanceStore.ts`. | **Low** |
| Docs drift | Expo Router v4, `nueva-transaccion.tsx`, "100% funcional en memoria" (`README.md:18,33,63`) | Uses Expo Router v6 (`package.json:19`), `agregar-transaccion.tsx` / `editar-transaccion.tsx`, and live REST API (`src/services/api.ts`). | **Low** |
| Dependencies | — | `npm audit --omit=dev --audit-level=high` (2026-12-10) fails with 50 advisories (17 high, 3 critical), including `zod <4.6.6` and transitive Expo/RN packages (`@xmldom/xmldom`, `undici`, `ws`, `tar`). | **High** |

## 4. Recommended Next Specs

1. `tooling-oxlint-oxfmt` (**Tier 2**): Adopt `oxlint` and `oxfmt`, wire `Makefile` (`lint`, `fmt`, `fmt-fix`, `scan`, `doctor`), and fix baseline lint/format issues.
2. `characterization-tests` (**Tier 2**): Add Jest + React Native Testing Library covering `src/utils/currency.ts`, `src/services/api.ts`, and `useFinanceStore`. Wires `make test`.
3. `ci-devsecops-pipelines` (**Tier 3**): Add GitHub Actions workflows for PR checks (`oxlint`, `oxfmt --check`, `tsc`, tests, SCA, secret scanning).
4. `mobile-auth-security-privacy` (**Tier 3**): Multi-user auth client with `expo-secure-store`, biometric lock, privacy mode (hide balances), and removing tracked `.env.*` files.
5. `store-reliability-refactor` (**Tier 2**): Dynamic categories from API, remove fake `id: 0` fallback and `ngrok` header, make type-change edits safe, eliminate `any` types.
