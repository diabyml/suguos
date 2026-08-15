# ADR 0001: pnpm and Turborepo foundation

- Status: Accepted
- Date: 2026-08-13

Sugu OS uses one pnpm workspace and Turborepo task graph. Portable business meaning lives in `@sugu/*` packages; runtime-specific UI and privileged Electron code remain in their owning applications. This records the canonical decision from `docs/25_MONOREPO_ARCHITECTURE.md` rather than introducing new product policy.
