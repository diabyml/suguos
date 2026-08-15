# Sugu OS Progress

Canonical product brand: **Sugu**. Platform: **Sugu OS**. Back office: **Sugu Business**. Front office: **Sugu Commerce**. Localization architecture: `fr-ML` MVP / `bm-ML` P1 per `26_BRAND_AND_LOCALIZATION.md`.

This file is the implementation ledger. Coding agents must keep it current.

## Current milestone

Milestone 0 — Foundation

Status: complete — canonical workspace, application foundations, Supabase catalog migration, generated types and acceptance gates validated

## Completed

- Product/architecture documentation baseline created.
- Canonical pnpm/Turborepo workspace and all three application foundations validated.
- Milestone 0 monetization catalog, portable entitlement contracts and development seed validated.

## Next recommended task

- Begin Milestone 1 tenancy/auth and merchant subscription binding in dependency order.
- Add `merchant_subscriptions`, entitlement overrides/events, resolved entitlement RPCs and RLS only when the canonical merchant/membership schema exists.
- Preserve installed-client compatibility and keep all gated writes server-authoritative.

## Known limitations

- The supplied `.git` directory is not valid Git metadata in this environment, so Git status/diff history is unavailable until repository metadata is restored.
- Orange Money is selected as the canonical first integrated payment provider for Mali. Live production credentials, Orange Mali commercial/KYA approval, exact API contract fields/callback capabilities, settlement model and provider fees are external onboarding items and must be verified before activation. Costing method remains intentionally not selected.

---

## Entry template

### YYYY-MM-DD — Task name

Status: done | partial | blocked

#### Completed
- ...

#### Database / migrations
- ...

#### Tests
- ...

#### Known limitations
- ...

#### Next recommended task
- ...


## Milestone 0 — Official scaffold verification log

Fill this during bootstrap. Do not copy commands from memory; record what was verified and actually executed.

### Monorepo / pnpm + Turborepo
- Verified: 2026-08-13
- Official source: https://pnpm.io/installation, https://pnpm.io/workspaces, https://turborepo.com/docs/getting-started
- Exact command(s): `npx get-pnpm`; `corepack prepare pnpm@11.21.0 --activate`; `pnpm dlx create-turbo@latest /tmp/sugu-turbo-scaffold --package-manager pnpm --skip-install --no-git`
- Version/template/options: pnpm 11.21.0 stable; create-turbo current default example
- Adaptations: retained canonical root docs; created Sugu workspace/task configuration and discarded irrelevant sample apps
- Smoke/check result: scaffold passed; root frozen install and all 76 Turbo lint/typecheck/test/build tasks passed on 2026-08-15

### Mobile / Expo
- Verified: 2026-08-13
- Official source: https://docs.expo.dev/get-started/create-a-project/
- Exact command(s): `pnpm create expo-app apps/sugu-business-mobile --template default@sdk-57 --no-install --no-agents-md`
- Version/template/options: Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, TypeScript 6.0.3
- Adaptations: canonical package name, workspace dependencies, bundled French shell, TanStack Query/Form and NativeWind stable declarations; nested Git metadata removed
- Smoke/check result: scaffold generation passed; build/start pending dependency install

### Web / TanStack Start
- Verified: 2026-08-13
- Official source: https://tanstack.com/start/latest/docs/framework/react/getting-started
- Exact command(s): official fallback example command `pnpm dlx gitpick TanStack/router/tree/main/examples/react/start-basic apps/sugu-commerce-web` (the preferred `@tanstack/cli` package repeatedly timed out)
- Version/template/options: official `start-basic`; TanStack Start 1.168.44 declaration, Vite/Tailwind template
- Adaptations: canonical package name, `workspace:*` i18n, French foundation route
- Smoke/check result: official example extraction passed; build/start pending dependency install

### Desktop / Electron Forge
- Verified: 2026-08-13
- Official source: https://www.electronforge.io/templates/vite and https://www.electronforge.io/guides/framework-integration/react-with-typescript
- Exact command(s): `npx --yes create-electron-app@latest apps/sugu-business-desktop --template=vite-typescript`
- Version/template/options: Electron Forge 7.11.2 Vite TypeScript template; React added per official guide
- Adaptations: nested npm/Git artifacts removed; context isolation, sandbox, no Node integration, CSP, navigation denial, narrow frozen preload contract, fuses retained
- Smoke/check result: generated files passed; Electron security assertions and Linux x64 package build passed on 2026-08-15

### Supabase CLI
- Verified: 2026-08-13
- Official source: https://supabase.com/docs/guides/local-development/cli/getting-started and https://supabase.com/docs/guides/local-development/cli-workflows
- Exact command(s): intended project-local `pnpm supabase init`, then `pnpm db:start`, `pnpm db:reset`, `pnpm db:types`, `pnpm db:test`
- Version/options: Supabase CLI 2.113.0 selected as root dev dependency
- Smoke/check result: local reset, seed, 8 pgTAP assertions and generated TypeScript types passed on 2026-08-15

### 2026-08-13 — Milestone 0 foundation implementation

Status: partial

#### Completed
- Created canonical root workspace/Turborepo configuration, CI, boundary checker, environment example, ADR directory, all three official application foundations, and all canonical shared package boundaries.
- Added pure foundations for money, commands/errors, authorization, entitlement snapshots, provider-neutral payment status, query keys, outbox contracts, i18n/formatters, generated type ownership, design tokens and fixtures.
- Added secure Electron defaults and provider-neutral/no-secret boundaries.

#### Database / migrations
- Supabase directories and root commands are reserved. CLI initialization and monetization catalog migration remain incomplete because installation did not finish.

#### Tests
- Not run. Repeated npm registry `ETIMEDOUT`/tarball timeout errors prevented a complete root install and lockfile generation.

#### Known limitations
- Milestone 0 is not complete: no root lockfile, frozen install, app build/boot, Turbo gates, Supabase start/reset/types/database tests, or migration exists yet.
- The current filesystem was not a Git repository at task start; nested scaffold Git metadata was removed.

#### Next recommended task
- Retry `pnpm install` when registry access is stable, initialize Supabase, add/test the Milestone 0 monetization catalog migration and fake full-access development seed, generate types, then run every acceptance gate.

### 2026-08-15 — Milestone 0 validation and monetization contracts

Status: done

#### Completed
- Restored the single frozen pnpm workspace install and validated all 21 first-party workspaces.
- Completed `@sugu/entitlements` with all 22 canonical boolean/limit codes, subscription states, client-safe versioned snapshot fields, explicit absent-limit behavior, usage-capacity checks and server-issued lease interpretation.
- Added canonical subscription error/event/source contracts to `@sugu/contracts`.
- Expanded the non-public `development_full_access` seed through the real plan-entitlement mapping path without adding a commercial price or client bypass.

#### Database / migrations
- Reset the local Supabase database and applied `20260813110000_monetization_catalog.sql` successfully.
- Seeded all 22 foundation entitlement definitions and mappings.
- Regenerated the single canonical `packages/supabase-types/src/database.ts` output from the local schema.
- Merchant subscription binding, overrides, events, resolved snapshot functions and tenant RLS remain Milestone 1 work because the canonical merchant/membership schema does not exist yet.

#### Tests
- `pnpm install --frozen-lockfile`: pass.
- `pnpm run ci`: pass, 76/76 Turbo tasks including boundaries, lint, typecheck, unit tests, Expo web export, TanStack production build, Electron security assertions and Electron Linux x64 packaging.
- `@sugu/entitlements`: 5 tests pass; `@sugu/contracts`: 2 tests pass.
- `pnpm run db:reset`: pass; `pnpm run db:test`: 8/8 pgTAP assertions pass; `pnpm run db:types`: pass.

#### Known limitations
- Git status/diff validation is unavailable because the supplied `.git` directory is not valid Git metadata.
- No final public FCFA prices are configured, by design.
- Electron Forge reports forward-looking Vite native config-loader warnings; current package generation passes.

#### Next recommended task
- Begin Milestone 1 with canonical tenancy/auth/membership migrations, then bind merchant subscriptions and implement tenant-safe resolved entitlement contracts/RLS in the documented dependency order.


## Monetization foundation verification

During Milestone 0/1, record:

- [x] `@sugu/entitlements` package created and tested
- [x] plan/version/price/entitlement migrations created
- [x] no production FCFA amount hardcoded in client/domain logic
- [x] test/dev configuration uses real entitlement paths
- merchant subscription binding/RLS added in Milestone 1
- downgrade/grandfathering/offline entitlement tests executed

Final public price points remain a commercial configuration task and are not a blocker for completing the architecture.

## Orange Money verification log

Fill before implementing the live adapter.

- Verified date: 2026-08-09
- Official Orange source(s): Orange Developer — Orange Money Web Payment / M Payment; Orange Money FAQs; Orange Developer Quickstart
- Orange Money API/product version: Web Payment / M Payment 1.0 (official public product page)
- Mali availability confirmed: yes, by official Orange product/FAQ
- Merchant/KYA onboarding model: Orange Money merchant status / local Orange approval required; exact Sugu merchant/submerchant model pending Orange Mali agreement
- Settlement model approved for Sugu merchants: pending
- OAuth/token requirements: Orange Developer Client ID/Client Secret; official general quickstart uses OAuth 2.0 client credentials / bearer token
- Exact payment endpoint/schema: verify from current Orange Money merchant API reference before implementation
- Callback/webhook behavior: verify from current Orange Money merchant API reference/contract
- Status-query behavior: verify from current Orange Money merchant API reference/contract
- Refund capability: do not assume; verify contract/API
- Sandbox/UAT credentials status: pending Orange onboarding
- Production credentials status: pending Orange onboarding
- Commercial fee/contract notes: Orange directs merchants to local operator; pending
- Implementation assumptions/ADR: provider-neutral core + server-only Orange adapter; merchant-initiated OTP payment flow; no assumed recurring debit
