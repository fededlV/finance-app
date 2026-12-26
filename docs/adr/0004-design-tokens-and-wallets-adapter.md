# ADR 0004: Design Tokens and Wallets Repository Adapter

- **Status:** Accepted
- **Date:** `2026-12-22`
- **Spec:** [specs/pajarito-rebrand-wallets-ui/spec.md](../../specs/pajarito-rebrand-wallets-ui/spec.md)

## Context

Screens hardcode colours, so Light mode is incomplete and a rebrand would touch every file again. The Pajarito design also adds wallets with yield tracking, which `finance-api` does not support yet.

## Decision

1. **Semantic tokens.** Figma variables become CSS variables consumed through Tailwind class names, with a TypeScript copy for APIs that need raw colours (navigation, icons, charts). A test keeps both in step.
2. **Accessible text variants.** Text uses separate tokens where the Figma value misses WCAG AA contrast.
3. **Wallets repository.** Screens and the store depend on a `WalletsRepository` interface. One factory chooses the implementation; for now it returns an in-memory mock.
4. **Visible sample data.** Wallet surfaces carry a demonstration badge while the mock is active, and mock amounts never mix with API totals.

## Alternatives Considered

- **`dark:` classes with raw palette colours:** duplicates every colour decision at each use; rejected.
- **Mock responses inside `src/services/api.ts`:** mixes sample data with the authenticated client; rejected.
- **Wait for the wallets API:** blocks validation of the UI and of the data contract; rejected.

## Consequences

- A palette change happens in one place.
- Replacing the mock requires a new repository implementation and a factory change, not screen edits.
- Wallets created in this phase disappear when the session ends.
