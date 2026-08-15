# Monorepo Architecture — Sugu OS

Status: **Canonical repository architecture**  
Applies to: mobile, desktop, WhatsApp Commerce web, shared TypeScript packages, Supabase backend, CI and coding-agent workflow  
Primary tooling: **pnpm workspaces + Turborepo**

---

## 1. Decision

Sugu OS is implemented as **one monorepo**.

This is no longer an optional repository layout. All first-party applications and shared code live in the same Git repository so that domain contracts, generated database types, authorization capabilities, validation, query keys, analytics definitions and sync contracts evolve atomically.

The monorepo does **not** mean all clients share UI or runtime-specific code. It means:

- one source repository
- one workspace dependency graph
- one root lockfile
- one Supabase backend directory
- one documentation set
- one CI task graph
- explicit package boundaries
- separate deployable applications

### Canonical tools

- **pnpm workspaces** — dependency installation and local workspace linking
- **Turborepo** — task graph, caching, affected execution and orchestration
- **TypeScript strict mode** — all first-party TypeScript packages/apps
- **Supabase CLI** — local backend, migrations, functions, generated types

Do not introduce Nx, Lerna, Rush, Yarn workspaces, npm workspaces or another monorepo orchestrator unless an ADR explicitly replaces this architecture.

### Official bootstrap verification

Repository architecture is canonical, but bootstrap commands are time-sensitive. Before initializing the monorepo or any first-party app, follow `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md`. The coding agent must browse current official pnpm/Turborepo/Expo/TanStack/Electron Forge/Supabase documentation, use the current official scaffold command/template, and record the exact source and command in `PROGRESS.md`.

Never reconstruct a framework starter manually from memory when an official scaffolder exists. Official scaffold output may be adapted to these Sugu workspace boundaries after the generated project has been smoke-tested.

---

## 2. Canonical repository tree

```text
sugu-os/
├─ apps/
│  ├─ sugu-business-mobile/                 # Expo + React Native + NativeWind
│  │  ├─ app/                          # Expo Router routes
│  │  ├─ src/
│  │  ├─ assets/
│  │  ├─ app.config.ts
│  │  └─ package.json
│  │
│  ├─ sugu-business-desktop/                # Electron + React desktop back office
│  │  ├─ src/
│  │  │  ├─ main/
│  │  │  ├─ preload/
│  │  │  └─ renderer/
│  │  ├─ forge.config.ts
│  │  └─ package.json
│  │
│  └─ sugu-commerce-web/           # TanStack Start front office
│     ├─ src/
│     └─ package.json
│
├─ packages/
│  ├─ domain/                          # pure business types/rules/state machines
│  ├─ contracts/                       # command DTOs, events, canonical errors
│  ├─ validation/                      # portable runtime schemas
│  ├─ authz/                           # merchant-role capability IDs + pure authorization helpers
│  ├─ entitlements/                    # Sugu plan-entitlement IDs, snapshot types and pure helpers
│  ├─ supabase-types/                  # generated Database types only
│  ├─ data-access/                     # injected-client query/repository helpers
│  ├─ payment-core/                    # provider-neutral payment contracts/status/errors
│  ├─ query-keys/                      # deterministic TanStack Query key factories
│  ├─ sync-core/                       # outbox envelopes/idempotency/conflict contracts
│  ├─ analytics/                       # canonical metric IDs/formula helpers
│  ├─ i18n/                            # locale config/resources/formatters
│  ├─ design-tokens/                   # platform-neutral visual tokens
│  ├─ ui-web/                          # optional shared DOM primitives for web + desktop
│  ├─ ui-native/                       # optional shared React Native primitives
│  ├─ test-fixtures/                   # factories/builders/seed helpers for tests
│  ├─ eslint-config/                   # shared ESLint configuration
│  └─ typescript-config/               # shared tsconfig bases
│
├─ supabase/
│  ├─ migrations/
│  ├─ functions/
│  │  └─ _shared/
│  ├─ tests/
│  ├─ seed.sql
│  └─ config.toml
│
├─ docs/
│  ├─ 00_README.md
│  ├─ ...
│  ├─ 25_MONOREPO_ARCHITECTURE.md
│  ├─ ADR/
│  ├─ PROGRESS.md
│  └─ CHANGELOG.md
│
├─ scripts/                             # repo automation, no product business logic
├─ .github/workflows/                   # or equivalent CI provider config
├─ AGENTS.md
├─ package.json
├─ pnpm-workspace.yaml
├─ pnpm-lock.yaml
├─ turbo.json
├─ tsconfig.json
├─ .npmrc
├─ .gitignore
└─ README.md
```

### Naming rule

Workspace package names use a private namespace, for example:

```text
@sugu/domain
@sugu/contracts
@sugu/validation
@sugu/authz
@sugu/entitlements
@sugu/supabase-types
@sugu/data-access
@sugu/query-keys
@sugu/sync-core
@sugu/analytics
@sugu/i18n
@sugu/design-tokens
@sugu/ui-web
@sugu/ui-native
```

Applications may use private package names such as `@sugu/business-mobile`, `@sugu/business-desktop` and `@sugu/commerce-web`.

All first-party workspaces are `private: true` unless there is a deliberate future decision to publish a package.

---

## 3. pnpm workspace policy

Root `pnpm-workspace.yaml` must include the application and package workspaces.

Canonical baseline:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

The Supabase directory is **not** a normal Node workspace unless a specific tool inside it requires a package manifest. Do not turn migrations into an npm package.

### Internal dependency rule

First-party package dependencies must use the pnpm workspace protocol:

```json
{
  "dependencies": {
    "@sugu/domain": "workspace:*",
    "@sugu/contracts": "workspace:*"
  }
}
```

This prevents accidentally resolving a stale registry package instead of the local source.

### Lockfile rule

- exactly one root `pnpm-lock.yaml`
- no nested npm/yarn/pnpm lockfiles inside apps or packages
- CI installs with a frozen lockfile
- dependency changes that affect any workspace update the root lockfile in the same commit

### Workspace-cycle rule

Workspace dependency cycles are forbidden. Configure pnpm to fail or CI to fail when cycles are detected.

---

## 4. Package-boundary philosophy

Share **business meaning**, not platform accidents.

### Must be shared when runtime-portable

- merchant/order/payment/inventory/customer types
- command inputs/outputs
- canonical error codes
- domain event names
- pure state-transition helpers
- money/quantity helpers
- authorization capability identifiers
- Sugu monetization entitlement identifiers/value types/client-safe snapshot types
- validation schemas that work across target runtimes
- Supabase generated types
- analytics metric definitions
- localization locale IDs/resources/formatting helpers
- query-key factories
- offline command envelope/idempotency contracts
- design tokens
- test factories

### Must remain platform-specific

- Expo Router routes
- React Native components/navigation/native APIs
- Electron main/preload code
- filesystem/printer/scanner/updater APIs
- browser/TanStack Start server-runtime details
- OS credential storage
- mobile SQLite adapter
- desktop SQLite adapter
- push-notification native setup
- platform-specific UI composition

### UI sharing rule

Do not attempt a universal component tree across React Native and DOM.

- `ui-web` may contain shallow DOM primitives used by desktop renderer and web where genuinely identical.
- `ui-native` may contain shallow React Native primitives.
- both may depend on `design-tokens`.
- feature pages/screens remain inside their application unless there is a proven reusable package boundary.
- do not create a shared package merely to avoid a small amount of duplicated presentation code.

---

## 5. Dependency direction

The dependency graph must flow inward toward pure packages.

```text
                         apps/*
             /---------|------|--------------\
            v          v      v               v
        ui-web      ui-native i18n         data-access
            \          /      |               |
             \        /       |               v
              design-tokens     |          query-keys
                                       |
                         +-------------+-------------+
                         |             |             |
                         v             v             v
                    validation      authz        sync-core
                         \             |            /
                          \            |           /
                           v           v          v
                             contracts
                                 |
                                 v
                               domain

supabase-types is a leaf-like generated contract package consumed by
`data-access` and apps; it must not import application code.
```

### Hard rules

1. `packages/domain` depends on no app, UI, Supabase client, Expo, Electron or DOM library.
2. `packages/contracts` may depend on `domain`, never on apps.
3. `packages/validation` may depend on `domain/contracts`, never on UI/apps.
4. `packages/authz` may depend on `domain/contracts`, never on UI/apps.
5. `packages/payment-core` may depend on `domain/contracts`, contains no secrets/network client and never imports apps or Orange server adapter.
6. `packages/data-access` accepts/injects environment-appropriate Supabase clients; it must not own mobile/browser/Electron session persistence.
7. `packages/sync-core` defines portable sync contracts, never opens SQLite itself.
8. `packages/ui-web` cannot be imported by mobile.
9. `packages/ui-native` cannot be imported by web or Electron renderer.
10. No package imports files by walking into another workspace using `../..` paths. Import through that package's declared public exports.
11. No package may import from an application.
12. Domain/contracts/authz/database logic must not depend on `@sugu/i18n`; localization is a presentation/messaging concern.
13. `test-fixtures` may depend on production packages; production packages must never depend on `test-fixtures`.
14. Dependency cycles are defects, not something to suppress.

---

## 6. Public package APIs

Every shared package exposes a deliberate public API through `package.json` exports and/or a small `src/index.ts`.

Avoid deep imports such as:

```ts
import { x } from '@sugu/domain/src/internal/order/helpers'
```

Prefer:

```ts
import { canTransitionOrder } from '@sugu/domain/order'
```

Internal implementation folders are private unless explicitly exported.

This allows package refactors without rewriting all three clients.

---

## 7. Canonical package responsibilities

### `@sugu/domain`

Contains only pure, portable domain concepts:

- IDs/value-object TypeScript types
- order/payment/fulfillment/inventory state enums
- allowed state-transition maps for client UX prevalidation
- money/quantity primitives and pure helpers
- unit-of-measure identifiers
- channel identifiers
- domain policy constants that are already canonicalized in docs

SQL remains final transactional authority.

### `@sugu/contracts`

Contains application-to-domain contracts:

- canonical command names
- command input/output TypeScript types
- domain event envelopes
- offline mutation envelope
- idempotency key contract
- canonical application/domain error codes
- report/filter DTOs where shared

Do not place live Supabase clients here.

### `@sugu/validation`

Contains portable validation schemas for shared DTOs/forms where they can run unchanged in the target runtimes.

A validation schema does not replace Postgres constraints or RLS.

### `@sugu/authz`

Contains:

- capability constants from `11_PERMISSIONS_MATRIX.md`
- role default capability maps for UI hints
- pure helpers for capability checks

Server/database authorization remains authoritative. Client helpers only improve UX.

### `@sugu/supabase-types`

Generated from the canonical Supabase schema.

Rules:

- generated output is not manually edited
- regeneration occurs after migrations
- apps/packages import DB types from this workspace, not copy generated files
- CI detects stale generated types

### `@sugu/data-access`

Contains runtime-neutral query/repository building blocks that accept an injected typed Supabase client.

Allowed:

- typed select/query functions
- RPC wrappers
- DTO mapping
- error normalization
- pagination helpers

Not allowed:

- Electron IPC
- Expo SecureStore/session setup
- browser localStorage session setup
- service-role credentials
- SQLite implementation

Runtime/session adapters stay in apps.

### `@sugu/query-keys`

Single source for deterministic TanStack Query key factories shared by clients that query the same resource semantics.

### `@sugu/sync-core`

Portable synchronization semantics:

- command envelope
- idempotency metadata
- retry classifications
- conflict/reconciliation result types
- sync status model

Actual SQLite schemas, jobs and storage APIs live in mobile/desktop app adapters.

### `@sugu/analytics`

Canonical metric IDs and pure calculation/display helpers that correspond exactly to `13_REPORTING_METRICS.md`.

SQL/reporting views remain authoritative for cross-row aggregate results.

### `@sugu/i18n`

Purpose:

- canonical supported locale IDs and fallback order
- translation resources/namespaces
- portable i18next initialization/configuration
- semantic translation-key conventions
- `Intl`-based formatting helpers
- translation-resource validation tests

Rules:

- default/fallback locale is `fr-ML`
- `bm-ML` is P1 production coverage
- apps own runtime-specific locale detection/provider wiring
- domain/contracts/database/RLS must not depend on localized human strings
- critical offline translations are bundled in mobile/desktop packages

See `26_BRAND_AND_LOCALIZATION.md`.

### `@sugu/design-tokens`

Only platform-neutral visual tokens:

- semantic color names/values
- spacing scale
- radii
- typography metadata
- density constants where useful

Do not put DOM classes or React Native components here.

### `@sugu/ui-web`

Optional shared DOM React primitives for Electron renderer + web.

It may wrap selected shadcn/ui primitives where behavior is genuinely shared. It must not become a giant cross-product feature layer.

### `@sugu/ui-native`

Optional NativeWind/native primitives for mobile.

### `@sugu/test-fixtures`

Test-only factories and deterministic fixtures. Never imported by production runtime code.

---

## 8. Supabase ownership in the monorepo

There is exactly one canonical `supabase/` directory.

```text
supabase/
├─ migrations/
├─ functions/
├─ tests/
├─ seed.sql
└─ config.toml
```

Rules:

1. All schema changes are SQL migrations in this directory.
2. All clients consume the same resulting schema.
3. RLS tests live with backend tests and must be runnable from root CI tasks.
4. Generated TypeScript DB types are written into `packages/supabase-types`.
5. Edge Functions do not get a second copy of domain truth.
6. If a pure workspace package can be safely bundled for an Edge Function, it may be reused; if the Edge runtime/toolchain cannot safely consume it, server-specific shared code belongs in `supabase/functions/_shared` and must stay consistent with canonical contracts/tests.
7. Never move service-role keys or provider secrets into workspace packages consumed by clients.

### Migration/type generation sequence

For a schema-changing task:

```text
migration
  -> local reset/migrate
  -> database/RLS tests
  -> regenerate @sugu/supabase-types
  -> typecheck dependent workspaces
  -> implement/update application code
```

An agent must not hand-edit generated types to make compilation pass.

---

## 9. Application boundaries

### `apps/sugu-business-mobile`

Owns:

- Expo app/runtime config
- Expo Router routes
- React Native feature UI
- NativeWind composition
- mobile auth/session adapter
- Expo SQLite storage adapter
- camera/barcode/native integrations
- push notifications

Consumes shared domain/contracts/validation/authz/data-access/query-keys/sync-core/design-tokens packages.

### `apps/sugu-business-desktop`

Owns:

- Electron main process
- preload contract
- renderer
- desktop auth/session adapter
- desktop SQLite adapter
- printer/scanner/filesystem/updater/secure-storage integrations
- Electron Forge packaging config

Consumes the same canonical domain/business packages as mobile.

### `apps/sugu-commerce-web`

Owns:

- TanStack Start routes/server functions
- storefront/customer UI
- browser/server runtime adapters
- front-office auth/session where applicable
- public storefront SEO/rendering behavior
- commerce integration presentation

WhatsApp webhook and secret-bearing provider operations remain in Supabase Edge Functions/integration server code according to the integration docs.

---

## 10. Root scripts

The root `package.json` is an orchestrator, not an application.

Illustrative script contract:

```json
{
  "private": true,
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "test:unit": "turbo run test:unit",
    "test:e2e": "turbo run test:e2e",
    "check": "turbo run lint typecheck test",
    "format": "turbo run format",
    "db:start": "supabase start",
    "db:stop": "supabase stop",
    "db:reset": "supabase db reset",
    "db:test": "<project backend test command>",
    "db:types": "<generate into packages/supabase-types>",
    "ci": "turbo run lint typecheck test build"
  }
}
```

Exact commands are established during Milestone 0 according to the chosen stable tool versions. Their **semantic responsibilities** above are canonical.

---

## 11. Turborepo task graph

Turborepo orchestrates package/application scripts. Package-level scripts remain the source of what each task actually does.

Root `turbo.json` should establish at least:

- `build`
- `dev`
- `lint`
- `typecheck`
- `test`
- `test:unit`
- `test:e2e`
- `format`

Illustrative baseline:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", "build/**", ".output/**"]
    },
    "typecheck": {
      "dependsOn": ["^typecheck"],
      "outputs": []
    },
    "lint": {
      "outputs": []
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "test:unit": {
      "outputs": ["coverage/**"]
    },
    "test:e2e": {
      "cache": false,
      "outputs": ["test-results/**", "playwright-report/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "format": {
      "outputs": []
    }
  }
}
```

This is an architectural baseline, not a demand that every app emits the same build directory. Apps may use package-level Turborepo configuration/overrides for their true outputs.

### Cache rules

Do not cache tasks whose correctness depends on mutable external state unless inputs/environment are correctly represented.

Generally:

- lint/typecheck/unit tests/build: cacheable
- dev servers: not cacheable, persistent
- E2E against mutable local services: normally not cached
- database migration/RLS integration tests: normally not cached unless environment is deterministic and explicitly modeled
- signing/publishing/release tasks: never rely on a cached prior publish side effect

### Environment rule

Any environment variable that changes a cacheable task's output must be declared in Turborepo task configuration or otherwise included in the task inputs. Secrets must not be printed into logs or checked into configuration.

---

## 12. Development commands

Developers/agents should be able to run the whole system or a focused app.

Examples of intended ergonomics:

```bash
pnpm dev
pnpm --filter @sugu/business-mobile dev
pnpm --filter @sugu/business-desktop dev
pnpm --filter @sugu/commerce-web dev
pnpm --filter @sugu/domain test
```

Use package filters rather than changing directories and running unrelated package managers.

---

## 13. TypeScript configuration

Shared base configurations live in `packages/typescript-config`.

Suggested bases:

```text
base.json
react-dom.json
react-native.json
node.json
electron-main.json
```

Rules:

- strict TypeScript everywhere
- application configs extend an appropriate workspace base
- do not force DOM libraries into React Native packages
- do not force React Native types into web packages
- Electron main/preload and renderer may use different base configs because they have different runtime capabilities
- shared pure packages use the narrowest environment possible

---

## 14. Linting and boundary enforcement

`packages/eslint-config` contains common lint rules plus runtime-specific presets.

CI must detect at least:

- undeclared dependencies
- imports across forbidden app/package boundaries
- deep imports that bypass package exports where enforcement is available
- use of DOM-only packages in mobile shared code
- Electron APIs imported into renderer feature code
- service-role/secrets in client bundles where detectable
- circular workspace dependencies

Turborepo boundary tooling may be enabled when stable/appropriate for the selected release, but the architectural rules in this document remain mandatory even if enforcement is implemented through ESLint/custom scripts instead.

---

## 15. Environment files and secrets

Environment ownership is per deployable application/service.

Example:

```text
apps/sugu-business-mobile/.env.example
apps/sugu-business-desktop/.env.example
apps/sugu-commerce-web/.env.example
supabase/.env.example              # local/server integration examples only
```

Rules:

- no root `.env` dumping every secret into every app
- client-safe public Supabase URL/anon/publishable key may be configured per client as required
- provider secrets/service-role keys remain server/CI secrets
- Electron signing credentials are release secrets, not desktop runtime env
- Expo signing/push credentials remain in appropriate secure build infrastructure
- Turborepo environment declarations must never make a secret client-visible

---

## 16. CI architecture

CI is one repository pipeline with workspace-aware jobs.

### Pull request baseline

At minimum:

1. checkout
2. install approved Node/pnpm versions
3. `pnpm install --frozen-lockfile`
4. validate workspace dependency graph / no cycles
5. lint
6. typecheck
7. unit tests
8. Supabase migration + RLS/invariant tests when backend/domain changes
9. build affected web/shared packages as appropriate
10. mobile static/config checks when mobile/shared dependencies change
11. desktop main/preload/renderer checks when desktop/shared dependencies change
12. documentation/reference validation

Affected-package execution may be used to reduce CI time, but security/backend invariants must still run whenever a dependency that can affect them changes.

### Main/release baseline

Run the complete required suite rather than trusting only affected execution for release-critical validation.

Desktop packaging/signing, mobile release builds and web deployment are separate deploy jobs even though source lives in one repository.

---

## 17. Deployment independence

Monorepo does **not** mean one deployment.

The three applications have independent release lifecycles:

```text
sugu-business-mobile     -> Expo/EAS/mobile stores or chosen distribution
sugu-business-desktop    -> Electron Forge signed installers/update channel
sugu-commerce-web         -> chosen web hosting/deployment
supabase                 -> migrations/functions/backend deployment
```

A change to a shared contract may require coordinated releases. The change author/agent must identify affected clients before merging.

Database migrations must remain backward-compatible where old mobile/desktop clients may continue running during rollout, or the migration requires an explicit coordinated-release ADR/runbook.

---

## 18. Shared contract change protocol

Changes to `domain`, `contracts`, `validation`, `authz`, `supabase-types`, `sync-core` or public DB/RPC contracts can affect multiple apps.

Before merging such a change:

1. identify all dependent workspaces
2. preserve backward compatibility when deployed clients can lag
3. update tests across affected surfaces
4. update relevant docs
5. regenerate types after schema changes
6. run the dependent workspace checks
7. record breaking migration/release requirements in `PROGRESS.md` and an ADR when architectural

Do not make a database/RPC breaking change assuming all installed desktop/mobile clients update immediately.

---

## 19. Database backward-compatibility rule

Because mobile and desktop are installed clients, the backend must tolerate a supported version window.

Prefer:

- additive columns with defaults/nullability before destructive cleanup
- new RPC versions/contracts before removing old ones
- compatibility views/projections where justified
- staged migrations
- feature flags/entitlements for rollout

Avoid:

- renaming/removing fields in one migration while installed clients still depend on them
- changing enum/state semantics without a migration/release strategy
- changing command payload meaning in-place without compatibility handling

Exact support-window duration is an operations/release decision, but **installed-client compatibility must be considered for every shared contract migration**.

---

## 20. Supabase Edge Function and workspace rule

Edge Functions are deployed from `supabase/functions` and may have runtime/tooling constraints different from Node/Expo/Electron.

Therefore:

- pure domain constants/types may be shared only when the selected Supabase CLI/runtime reliably bundles them
- never pull DOM, Node-only, Expo or Electron dependencies into Edge Functions through a workspace package
- server-only provider integration code stays server-side
- duplicate implementations of critical money/inventory/order rules are forbidden; transactional authority remains SQL/RPC

If runtime compatibility blocks reuse, keep the shared **contract** canonical and put runtime-specific implementation in the Edge Function directory.

---

## 21. Testing package strategy

Tests live close to the code they verify, with central fixtures where valuable.

```text
packages/domain/src/**/*.test.ts
packages/contracts/src/**/*.test.ts
apps/sugu-business-mobile/src/**/*.test.tsx
apps/sugu-business-desktop/src/**/*.test.ts(x)
apps/sugu-commerce-web/src/**/*.test.ts(x)
supabase/tests/**
```

Cross-surface E2E suites may live under an app or a dedicated top-level test directory if an ADR chooses it.

`@sugu/test-fixtures` must provide deterministic domain fixtures, not hidden production behavior.

---

## 22. Code ownership and change locality

A feature should usually touch only:

```text
schema/domain contract (if needed)
+ one or more shared packages
+ the specific app feature
+ tests
+ docs/progress
```

Do not create cross-app imports to make a feature faster to implement.

Example: desktop POS cannot import `apps/sugu-business-mobile/src/features/sales/...`. Both clients should consume shared domain/contracts/data-access packages and implement their own presentation/runtime adapter.

---

## 23. Agent rules for adding packages

A coding agent may not create a new workspace package merely because code appears twice.

Before adding a package, answer:

1. Is the code genuinely shared by at least two consumers or clearly foundational/tooling?
2. Does it have a stable responsibility?
3. Can its runtime requirements be stated clearly?
4. Does it avoid creating a dependency cycle?
5. Is this code business/domain meaning or merely app-specific UI convenience?
6. Can the existing package public API reasonably own it?

If the answer is unclear, keep the code inside the app until a real boundary emerges.

Any new foundational package should be noted in `PROGRESS.md`; major graph changes require an ADR.

---

## 24. Agent rules for moving code

When extracting app code into a shared package:

- preserve behavior first
- add package tests
- define public exports
- replace app-local imports through the public package API
- remove the old duplicate implementation
- run all dependent app checks
- do not move platform-specific code into a supposedly portable package

Never leave two authoritative copies of an enum/state machine/error map after extraction.

---

## 25. Milestone 0 required deliverables

Monorepo foundation is complete only when all are true:

1. root `package.json` uses pnpm and is private
2. root `pnpm-workspace.yaml` includes `apps/*` and `packages/*`
3. one root `pnpm-lock.yaml` exists
4. Turborepo is configured at root
5. mobile workspace boots
6. web workspace boots
7. desktop workspace may be scaffolded immediately or activated by its P1 milestone, but its reserved path/name and shared boundaries already exist in architecture
8. shared `domain`, `contracts`, `entitlements`, `supabase-types`, config packages exist at minimum as needed by the first slice
9. Supabase local development runs from the root repository
10. generated DB type command writes to `packages/supabase-types`
11. lint/typecheck/test root tasks work
12. dependency cycles fail CI
13. applications use `workspace:*` for first-party package dependencies
14. no app imports another app
15. `AGENTS.md`, docs, `PROGRESS.md`, `CHANGELOG.md` are present
16. CI can determine and run required checks for changed workspaces without skipping release/security invariants

---

## 26. Monorepo acceptance invariants

The repository is considered architecturally healthy only if:

- one business-domain change can be consumed by all relevant clients without copy/paste
- one migration generates one shared DB type package
- no client owns a private competing order/inventory/payment truth
- mobile does not inherit DOM dependencies from shared packages
- web/desktop do not inherit React Native dependencies from shared packages
- Electron privileged APIs remain app-local to desktop main/preload
- package graph is acyclic
- shared packages have explicit public APIs
- root commands can validate the repository consistently
- deployable apps can release independently
- installed mobile/desktop compatibility is considered during backend contract changes

---

## 27. Non-goals

The monorepo is **not** intended to:

- force one UI component system across native and DOM
- force all apps to deploy together
- put every helper into a shared package
- put backend secrets into workspace libraries
- make Electron main code available to the web renderer
- make SQLite a shared remote truth
- replace Supabase migrations/RLS/RPC with TypeScript business logic
- publish internal packages to npm during MVP/P1
- introduce microservices simply because folders are colocated

---

## 28. Canonical implementation order

For a new repository:

```text
1. root pnpm/Turborepo workspace
2. shared TS/lint config packages
3. Supabase local backend
4. generated supabase-types package
5. domain + contracts + entitlements packages
6. monetization catalog contracts/migrations without hardcoded commercial prices
7. mobile and web application shells
8. tenancy/auth + merchant subscription/entitlement binding vertical slice
9. subsequent MVP milestones
10. Electron desktop P1 implementation in reserved app workspace
```

If desktop is explicitly promoted earlier, its app workspace can be scaffolded in Milestone 0, but this does not change canonical business-domain ownership.

---

## 29. Decision authority

This document supersedes earlier text that described monorepo vs separate repositories as an unresolved implementation choice.

**Canonical decision: Sugu OS uses a pnpm-workspace + Turborepo monorepo.**

A future departure requires an ADR with migration plan, ownership impact, CI impact, shared-contract strategy and deployment implications.


## Orange Money monorepo boundary

`@sugu/payment-core` is shared provider-neutral code. Orange Money network/auth implementation is server-only under trusted Supabase/server integration code as specified in `29_ORANGE_MONEY_API_INTEGRATION.md`. Apps can import payment contracts/statuses but cannot import provider credentials or server adapter code.
