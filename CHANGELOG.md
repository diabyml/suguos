# Changelog


### Monetization foundation — 2026-08-09

- Added `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`.
- Adopted the product rule: **Build monetization capability now. Tune monetization numbers later.**
- Added versioned plans/prices, stable entitlements/limits, merchant subscription lifecycle, audited overrides/events, downgrade preservation, grandfathered pricing, server-side feature gating and offline entitlement lease rules.
- Added canonical `@sugu/entitlements` monorepo package boundary.
- Moved subscription/usage-limit architecture into MVP foundation while keeping external billing-provider automation P1.
- Updated PRD, data model, feature matrix, agent plan, monorepo architecture, API contracts, testing, traceability, AGENTS rules, checklist and completeness audit.

### Sugu brand + localization architecture — 2026-08-09

- Selected **Sugu** as canonical company/master brand.
- Named platform **Sugu OS**, back office **Sugu Business**, and front office **Sugu Commerce**.
- Renamed canonical repository/workspace examples to `sugu-os`, `apps/sugu-*`, and `@sugu/*`.
- Added `26_BRAND_AND_LOCALIZATION.md`.
- Added `@sugu/i18n` as a canonical monorepo package.
- Defined `fr-ML` as complete MVP/default/fallback locale and `bm-ML` as human-reviewed P1 coverage.
- Added locale persistence, formatting, messaging/receipt, offline, QA, pseudo-localization and agent rules.
- Updated product, architecture, data model, feature matrix, agent plan, tests, traceability, monorepo, checklist and completeness audit.


All notable user-visible Sugu OS changes should be recorded here.

## Unreleased

### Milestone 0 foundation — completed 2026-08-15

- Added canonical pnpm/Turborepo structure, three official app foundations, shared `@sugu/*` package boundaries, localization/entitlement/payment contracts, CI and secure Electron defaults.
- Added the versioned monetization catalog migration, full non-public development entitlement configuration and generated Supabase types without inventing public FCFA prices.
- Completed portable subscription status/error/event/snapshot/limit/lease contracts and regression coverage.
- Passed the frozen install, all 76 monorepo tasks, Electron security/package checks, local Supabase reset, 8 pgTAP assertions and type generation.

### Official Milestone 0 scaffolding policy — 2026-08-09

- Added `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md`.
- Milestone 0 agents must search current official maintainer docs before initializing Expo, TanStack Start, Electron Forge, pnpm/Turborepo or Supabase tooling.
- Exact official source, scaffold command, template/version choice and monorepo adaptation must be logged in `PROGRESS.md`.
- Unofficial boilerplates and memory-based hand scaffolding are forbidden when an official scaffold exists.
- Fixed stale `PROGRESS.md` guidance that still treated the monorepo decision as unresolved.


### Sugu Business Desktop / Electron — 2026-08-09

- Added Electron desktop as a third Sugu OS surface and required P1 back-office client.
- Added `23_DESKTOP_BACK_OFFICE_ELECTRON.md` covering desktop product scope, React/TanStack renderer, POS, offline SQLite/outbox, parity and acceptance criteria.
- Added `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` covering context isolation/sandbox/IPC, secure storage, fuses, packaging/signing, auto-updates, printing/scanning and desktop release tests.
- Updated README, PRD, architecture, feature priorities, traceability, agent rules, testing policy, execution plan and implementation checklist for desktop.
- Desktop intentionally reuses canonical Supabase/RPC domains; no desktop-only commerce truth is permitted.


- Unified Sugu OS product specification established for Boutique Management + WhatsApp Commerce.

### Documentation v2 completeness pass — 2026-08-09

- Added complete WhatsApp storefront/cart/checkout/order-status UX specification.
- Added canonical feature priority and permission matrices.
- Added domain command/error contracts and exact reporting metric definitions.
- Added fulfillment/delivery, returns/exchanges, units of measure, receivables, supplier finance, campaigns, imports/exports and SaaS platform specifications.
- Extended canonical data model and security/testing requirements.
- Added API/data contracts and requirements traceability/completeness gate.
- Expanded agent milestones, checklist and AGENTS rules so autonomous coding agents do not invent product policy.

- Added canonical pricing/tax/discount allocation/rounding/order-number/receipt specification after completeness audit.
- Finalized merchant settings, product/customer tags, marketing opt-out fields, cash-session ownership, ledger sign conventions, and offline-sale reconciliation policy.
- Added merchant payment-method configuration and WhatsApp connection lifecycle; finalized due-date and rounding policies.
- Added final completeness audit; documentation baseline now passes MVP product/domain/agent-readiness coverage.

## 2026-08-09 — Orange Money API selected

- Selected Orange Money as Sugu's canonical first integrated digital payment provider for Mali.
- Added `29_ORANGE_MONEY_API_INTEGRATION.md`.
- Added provider-neutral `@sugu/payment-core` architecture and server-only Orange adapter boundary.
- Specified merchant connection/attempt/event persistence, reconciliation/idempotency, OAuth/secrets, French checkout states and production activation gate.
- Specified Orange Money for Sugu subscription invoice/renewal payments while preserving a separate billing money domain.
- Added requirement to re-verify current official Orange API details before implementation and not rely on legacy/unofficial examples.
