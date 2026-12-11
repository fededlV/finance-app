# Spec: Dependency Security Update (`finance-app`)

- **Change:** `deps-security-update` (P0.4)
- **Status:** Approved
- **Risk Tier:** Tier 2 (Feature — production dependency upgrades and SCA baseline cleanup; zero Tier 3 High-Risk Surfaces)
- **Date:** `2026-12-11`

## 1. Goal & Scope

Remediate the pre-existing production high/critical npm audit advisories in `finance-app` (`69` unique GHSAs: `66` high, `3` critical across `17` packages in `.github/sca-baseline.json`, expiring `2027-01-31`) without performing a destabilizing Expo SDK major upgrade (`54 -> 58`).

### In Scope
1. **Non-breaking remediation (`npm audit fix --omit=dev` + direct `zod` bump):**
   - Resolves `15` of the `17` vulnerable packages (`66` of `69` GHSAs), including **all 3 critical** advisories (`cross-spawn`, `shell-quote`, `tar`) and `zod` (`^4.6.7`, fixing `GHSA-mrhx-c7xc-m3w5`), plus `undici`, `ws`, `@xmldom/xmldom`, `node-forge`, `brace-expansion`, `browserslist`, `compression`, `image-size`, `js-yaml`, `nanoid`, `source-map-js`.
2. **Targeted `overrides` in `package.json` for remaining transitive high advisories (within Expo 54):**
   - `postcss` (`<=8.5.22` → override to `^8.5.34`): semver-compatible `8.x` minor bump resolving `GHSA-6g55-p6wh-862q` and `GHSA-r28c-9q8g-f849`.
   - `decode-uri-component` (`<=0.5.0` → test override to `^0.5.1` for `GHSA-qr28-fpjm-wq7f`): verify compatibility with `expo-router@6.0.23` / `query-string@7.1.3` across `make test` and `make build` (Metro/Expo Android bundle export).
   - *Fallback rule:* If `decode-uri-component@0.5.1` is ESM-only and breaks `query-string@7.1.3` (CJS `require`) during `make test` or `make build`, do **not** force a broken override — document the blocker, keep only `GHSA-qr28-fpjm-wq7f` in `.github/sca-baseline.json` (1 advisory instead of 69), and tie its removal to the future Expo SDK upgrade.
3. **Update `.github/sca-baseline.json`:**
   - Remove every resolved GHSA (target: `advisories: []`, or at most `1` documented residual entry if `decode-uri-component@0.5.1` is CJS-incompatible).
   - Update `updatedAt` and `note`.
4. **Verify Expo / React Native compatibility:**
   - Confirm `make fmt`, `make lint`, `make test`, `make scan`, and `make build` (`expo export --platform android --output-dir .expo/dry-run`) all exit `0`.

### Out of Scope
- Upgrading Expo SDK `54` → `58` or React Native `0.81` → newer major.
- Removing tracked `.env.development` / `.env.production` or adding mobile auth (`mobile-auth-security-privacy`).
- Modifying `.github/workflows/**`, `app/**`, or `src/**` application logic.

## 2. Acceptance Criteria

- **S1 — Zero Critical Advisories & Baseline Cleared/Minimized:**
  - *Given* updated `package.json`, `package-lock.json`, and `.github/sca-baseline.json`,
  - *When* running `make scan`,
  - *Then* it exits `0`, **0** `critical` advisories remain, and only documented Expo SDK 54 breaking-API blockers (`decode-uri-component@0.5.1` ESM-only, `image-size@2.x` DataView API in `metro@0.83.3`, `tar@8.x` Promise API in `@expo/cli@54`) remain in `.github/sca-baseline.json` matching `total_high_critical == baseline_count`.

- **S2 — No Runtime / Bundler Regressions:**
  - *Given* the updated dependency tree,
  - *When* running `make fmt && make lint && make test && make build`,
  - *Then* all commands exit `0`, all 21 Jest/RNTL tests pass, and `.expo/dry-run` produces a valid Android `.hbc` bundle.

- **S3 — Clean Lockfile & Zero Unintended Major Bumps:**
  - *Given* `git diff package.json`,
  - *When* inspecting direct dependencies,
  - *Then* `expo`, `expo-router`, `react`, and `react-native` remain on their Expo SDK 54 versions.

## 3. Risks & Mitigations

- **CJS/ESM mismatch on `decode-uri-component@0.5.1`:** `query-string@7.1.3` uses CommonJS `require('decode-uri-component')`. We explicitly test `make test` and `make build` (Metro bundling) and apply the documented fallback rule if `0.5.1` drops CJS support.
- **NativeWind / Tailwind CSS compatibility with `postcss@8.5.34`:** Verified via `make build` (Metro + NativeWind CSS transform) and `make test`.
