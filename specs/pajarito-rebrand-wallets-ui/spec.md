# Specification: `pajarito-rebrand-wallets-ui`

- **Change ID:** `pajarito-rebrand-wallets-ui`
- **Tier:** `Tier 2 (Feature)`
- **Surfaces:** `app/**, src/theme/**, src/components/**, src/hooks/**, src/mocks/**, src/services/wallets/**, src/services/preferencesStore*.ts, src/store/useThemeStore.ts, src/store/useWalletsStore.ts, src/types/wallets.ts, src/utils/yield.ts, app.json, global.css, tailwind.config.js, package.json, package-lock.json, assets/**, tests/**, README.md, GLOSSARY.md, docs/adr/0004-design-tokens-and-wallets-adapter.md`
- **Product Brief:** `N/A`
- **Status:** `Approved`
- **Approved By:** `Human (fededlV)`
- **Approval Date:** `2026-12-22`
- **Review Gate:** `auto`
- **Baseline Commit:** `f4b492c`
- **Created:** `2026-12-22`
- **ADR:** [docs/adr/0004-design-tokens-and-wallets-adapter.md](../../docs/adr/0004-design-tokens-and-wallets-adapter.md)

---

## 1. Objective

Phase A of the Pajarito rollout: rebrand the app, replace hardcoded colours with Light/Dark design tokens, and give Web a desktop layout while Mobile keeps bottom navigation. Existing screens keep using the current API endpoints. The new wallets feature ("Billeteras") ships as UI over a typed repository with an in-memory mock, so a later phase can swap in the real API without touching screens.

Design source: Figma file `z9i4HTcC7j6R82ideW8B1l`, pages `Fundamentos`, `Pantallas`, and `Pantallas Web`.

## 2. Assumptions & Preconditions

- `A1`: `finance-api` contains no wallet or `billetera` code. No API change is part of this spec.
- `A2`: Tier 2 rests on the authentication screens changing in presentation only (`S2.4`). `src/services/api.ts`, `src/services/tokenStorage.ts`, `src/services/refreshStore*.ts`, and `src/store/useAuthStore.ts` are not modified. If any of them must change, work stops and the change is re-triaged as Tier 3.
- `A3`: The app renders mostly fixed dark colours today, and the selected theme is not persisted. The "Sistema" option never shows as selected because the screen compares it with the resolved scheme.
- `A4`: Technical identifiers stay unchanged: `slug`, `scheme` (`appfinanzas`), `android.package` (`com.fededlv.financeapp`), the EAS `projectId`, and every `misfinanzas_*` storage key. Changing them would break upgrades, deep links, or stored sessions.
- `A5`: UI copy stays in Spanish, matching the existing product. Code, tests, and docs are in English.

### Design Decisions

- `D1` **Theme:** options are Claro, Oscuro, and Sistema, with Sistema as the default. Figma shows only the first two; Sistema already exists in the app and is kept.
- `D2` **Breakpoint:** the sidebar layout applies on Web at window width `>= 1024`. Narrower Web and all native devices use the bottom bar.
- `D3` **Mobile navigation:** the bottom bar holds Inicio, Movimientos, a central add button, Análisis, and Ajustes, as in Figma. Billeteras opens from a card on Inicio.
- `D4` **Mock visibility:** while the mock is active, every surface that shows wallet data displays a "Datos de demostración" badge. Mock amounts are never added to balances, movements, or statistics that come from the API.
- `D5` **Yield maths:** money is integer cents and TNA is integer basis points. The remunerated base is `min(balance, cap)`. Daily yield is `base * tna / 365`, monthly is 30 days, annual is 365 days. Each figure is rounded once, from the unrounded value.
- `D6` **Computed values win over sample figures:** Figma shows a 34,2% average TNA, but its four wallets give a balance-weighted 34,78%. Its "Mensual (30 días)" sample (`$ 11.083,00`) is annual/12; 30 days gives `$ 10.931,51`.
- `D7` **Contrast:** several Figma pairs miss WCAG AA for normal text, such as white on dark-mode brand (3,87:1) and income text on its subtle background in Light (2,96:1). Figma values are kept for fills, icons, and borders; text uses adjusted `*-text` tokens, and brand buttons use a fill that passes with white text.
- `D8` **Figma controls without backing behaviour are omitted:** password recovery, biometric login buttons, notifications bell, profile editing, daily-yield crediting, rate refresh, transfer simulation, savings goals, and yield entries in the movement list.
- `D9` **Screen capture:** Figma shows a toggle, but ADR 0003 makes protection always on. Ajustes shows a non-interactive "Siempre activa" row on native only.

## 3. Acceptance Criteria (Deterministic & Falsifiable)

### `S1`: Design Tokens & Theme
- **`S1.1`:**
  - **Given:** The token module in `src/theme/`
  - **When:** The token tests run
  - **Then:** Light and Dark expose identical token names, base values equal the Figma variables, and `global.css` declares the same value for every token in both modes.
- **`S1.2`:**
  - **Given:** Every text/background pair listed in the token tests, in both modes
  - **When:** The contrast ratio is computed
  - **Then:** Each pair is `>= 4.5:1`.
- **`S1.3`:**
  - **Given:** A user selects Claro, Oscuro, or Sistema
  - **When:** The app restarts and hydrates preferences
  - **Then:** The same option is applied and shown as selected, including Sistema. A missing, invalid, or unreadable stored value resolves to Sistema without throwing.
- **`S1.4`:**
  - **Given:** The completed change
  - **When:** `! grep -rnE '#[0-9a-fA-F]{3,8}\b|(bg|text|border)-(zinc|gray|black|white|red|green|blue|emerald)\b' app src/components --include='*.tsx'` runs
  - **Then:** It exits `0`. Category colours supplied by data outside those paths are unaffected.
- **`S1.5`:**
  - **Given:** `Plus Jakarta Sans` is still loading or failed to load
  - **When:** `RootLayout` renders
  - **Then:** Content renders with the system font after an error, and the lock overlay and app-switcher cover behave as before in both cases.

### `S2`: Pajarito Brand
- **`S2.1`:**
  - **Given:** `app.json`
  - **When:** Inspected by a test
  - **Then:** `name` is `Pajarito`, the Face ID text names Pajarito, `userInterfaceStyle` is `automatic`, and the `A4` identifiers equal their baseline values.
- **`S2.2`:**
  - **Given:** The icon, adaptive icon, splash, and favicon assets
  - **When:** Compared with the baseline commit
  - **Then:** All four contain Pajarito artwork exported from Figma at valid Expo dimensions.
- **`S2.3`:**
  - **Given:** An authenticated user whose `nombre` is `Ana`
  - **When:** Inicio renders
  - **Then:** The greeting is `Hola, Ana`; no user name or email is hardcoded in `app/` or `src/components/`.
- **`S2.4`:**
  - **Given:** The restyled login and register screens
  - **When:** `tests/auth-screens.test.tsx` and `tests/auth-guard.test.tsx` run with their assertions unmodified
  - **Then:** They pass, and `git diff f4b492c` is empty for the four files or globs named in `A2`.

### `S3`: Responsive Layout
- **`S3.1`:**
  - **Given:** Web at width `1024` or more
  - **When:** An authenticated screen renders
  - **Then:** A sidebar shows Inicio, Movimientos, Billeteras, Análisis, Ajustes, "Nuevo movimiento", and the signed-in user, and no bottom bar is rendered.
- **`S3.2`:**
  - **Given:** Web at width `1023`, or any native device at any width
  - **When:** An authenticated screen renders
  - **Then:** The `D3` bottom bar is rendered and no sidebar is rendered.
- **`S3.3`:**
  - **Given:** Web on any authenticated route
  - **When:** The window crosses the breakpoint
  - **Then:** The navigation switches and the current route is preserved.
- **`S3.4`:**
  - **Given:** Either navigation
  - **When:** Read by assistive technology
  - **Then:** Every item has a role and label, the active item reports `selected`, and native touch targets are at least 44x44.

### `S4`: Existing Screens on Current Endpoints
- **`S4.1`:**
  - **Given:** The restyled Inicio, Movimientos, Análisis, Ajustes, and movement forms
  - **When:** `make test` runs
  - **Then:** Existing suites pass, and `src/services/api.ts` and `src/store/useFinanceStore.ts` are unchanged except for presentation colours in the store.
- **`S4.2`:**
  - **Given:** The API returns no comparison data
  - **When:** Análisis renders
  - **Then:** It shows an explicit empty state. The `getDatosMesAnterior` sample fallback is removed.
- **`S4.3`:**
  - **Given:** Privacy Mode is on
  - **When:** Any screen renders an amount, wallets included
  - **Then:** The amount is masked through `MoneyText`, and no amount appears in text or accessibility labels.

### `S5`: Wallets Domain & Mock Adapter
- **`S5.1`:**
  - **Given:** The `WalletsRepository` interface with `list()` and `create(input)`
  - **When:** Screens and the store are inspected
  - **Then:** They depend only on the interface and its single factory; only the factory imports the mock.
- **`S5.2`:**
  - **Given:** A balance of `35000000` cents, TNA of `3800` basis points, and no cap
  - **When:** Yield is computed
  - **Then:** Daily is `36438`, monthly is `1093151`, and annual is `13300000` cents. With a cap of `10000000`, the base is `10000000`.
- **`S5.3`:**
  - **Given:** The four sample wallets from Figma
  - **When:** The summary is computed
  - **Then:** Capital is `115000000` cents, daily yield is `109575` cents, and weighted TNA is `3478` basis points. An empty list yields zeros, never `NaN`.
- **`S5.4`:**
  - **Given:** A wallet created during a session
  - **When:** The session ends or the signed-in user changes
  - **Then:** The wallets store and mock return to their initial state, and nothing was written to device storage or sent over the network.

### `S6`: Wallets UI
- **`S6.1`:**
  - **Given:** The wallets route in each state
  - **When:** Rendered
  - **Then:** Loading, error with retry, empty, and populated states are distinct, and the populated state shows the summary, one card per wallet, and the `D4` badge.
- **`S6.2`:**
  - **Given:** The new wallet form
  - **When:** The user enters a name, balance, TNA, and optional cap
  - **Then:** The estimate updates live using `D5`, and saving adds the wallet to the list once even if the button is pressed twice.
- **`S6.3`:**
  - **Given:** An empty name, a negative or empty balance, a TNA outside `0–1000%`, or a cap of zero or less
  - **When:** The user saves
  - **Then:** A field-level error is shown and `create` is not called.
- **`S6.4`:**
  - **Given:** Web at `>= 1024`, or any narrower or native layout
  - **When:** The new wallet form opens
  - **Then:** It appears as a centred dialog in the first case and as a full screen in the second.
- **`S6.5`:**
  - **Given:** Mock wallets are loaded
  - **When:** Inicio renders
  - **Then:** The API-sourced balance, income, expense, and savings equal their values without the wallets feature.

### `S7`: Full Verification Gate
- **`S7.1`:**
  - **Given:** All tasks completed
  - **When:** `make fmt && make lint && make test && make scan && make build` runs
  - **Then:** It exits `0` with no new `oxlint` warnings, and the `S1.2` bundle isolation gate from `screen-capture-protection` still passes.
- **`S7.2`:**
  - **Given:** The Web app running with a stubbed API
  - **When:** Each screen is captured at `1440` and `375` px in Light and Dark
  - **Then:** Screens match the Figma structure apart from the decisions above, with no console errors, clipping, or horizontal scroll.

## 4. Non-Functional Requirements

| Axis | Target / Justification |
| :--- | :--- |
| **Performance** | Theme switching causes no navigation remount; at most four font weights are bundled. |
| **Security** | No change to auth, token storage, app lock, or screen-capture behaviour (`A2`, `D9`). |
| **Accessibility** | WCAG 2.2 AA text contrast in both themes; labelled navigation and form errors. |
| **Privacy/PII** | Privacy Mode covers wallet amounts; wallet data stays in memory and is cleared with the session. |
| **Availability** | Font or preference failures fall back to system font and theme. |
| **Cost** | No new paid services. |
| **Compatibility** | Expo SDK 54 versions installed through `npx expo install`; `A4` identifiers preserved. |

## 5. Risks, Edge Cases & Failure Modes

- **Risk 1 (sample data mistaken for real money):** mitigated by `D4` and `S6.5`.
- **Risk 2 (large visual diff hides a regression):** each screen is a separate commit, and existing assertions stay unmodified.
- **Risk 3 (native-only rendering):** app icon, splash, system theme, and fonts need a device check on the next native build. Jest and Web cannot prove them.
- **Risk 4 (mock contract differs from the future API):** the repository interface isolates screens; the API spec may still change field names.

## 6. Boundaries & Out of Scope

- **In Scope:** brand assets and copy, tokens, theme persistence, responsive navigation, restyling of all existing screens, wallets list and creation over the mock, ADR 0004, and glossary terms.
- **Out of Scope:** `finance-api` changes; wallet editing, deletion, or persistence; every control listed in `D8`; identifier changes listed in `A4`; EAS builds, releases, and store listings.
