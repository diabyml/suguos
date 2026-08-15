# Coding-Agent Execution Plan

## 1. Agent mission

Build Sugu OS incrementally as a production-oriented system. Optimize for correctness, tenant security, reliable offline operations and maintainability before breadth.

The agent must not attempt to scaffold every future feature at once.

---

## 2. Mandatory workflow for every task

1. Read `AGENTS.md`.
2. Read relevant product/architecture docs, including `10_FEATURE_PRIORITY_MATRIX.md`, `11_PERMISSIONS_MATRIX.md`, `12_DOMAIN_COMMANDS_AND_ERRORS.md`, `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` for monetizable/gated features, and `20_REQUIREMENTS_TRACEABILITY.md` when applicable.
3. Read `PROGRESS.md` and recent migrations.
4. Inspect existing implementation before proposing new abstractions.
5. Define the smallest vertical slice that satisfies current milestone acceptance criteria.
6. Implement database/security first when feature requires schema/authorization.
7. Generate/update Supabase types.
8. Implement repository/command layer.
9. Implement UI.
10. Add tests.
11. Run typecheck/lint/tests/build checks relevant to changed area.
12. Update `PROGRESS.md`.
13. Update `CHANGELOG.md` for user-visible behavior.
14. Add ADR only for a meaningful architectural decision.

Never mark a milestone done because UI renders while persistence/security tests are missing.

---

## 3. Progress file format

After each feature or bug fix append/update:

```md
## YYYY-MM-DD — <short task name>

Status: done | partial | blocked

### Completed
- ...

### Database / migrations
- ...

### Tests
- ...

### Known limitations
- ...

### Next recommended task
- ...
```

Keep it concise and factual. Remove stale “next task” items when completed.

---

## 4. Milestone 0 — Foundation

Deliver:

- canonical pnpm workspaces + Turborepo monorepo from `25_MONOREPO_ARCHITECTURE.md`
- mandatory official scaffolding/toolchain verification from `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md`; search current maintainer docs immediately before initializing each app/tool and record exact sources/commands
- root `package.json`, `pnpm-workspace.yaml`, one `pnpm-lock.yaml`, `turbo.json`
- `apps/sugu-business-mobile` Expo application
- `apps/sugu-commerce-web` TanStack Start application
- reserved/canonical `apps/sugu-business-desktop` Electron application boundary; scaffold now if desktop is being implemented immediately, otherwise preserve the path/contracts for P1
- canonical shared package boundaries (`domain`, `contracts`, `i18n`, `entitlements`, `supabase-types`, config packages at minimum as needed)
- first-party package dependencies use `workspace:*`; package graph is acyclic
- Supabase local development setup
- strict TypeScript
- lint/test scripts
- environment examples
- generated database type package
- shared domain package
- canonical Sugu app/workspace naming (`sugu-os`, `@sugu/*`)
- `@sugu/i18n` with `fr-ML` fallback, translation namespaces, locale/formatting helpers and resource tests
- `@sugu/entitlements` with stable entitlement IDs/value types and client-safe entitlement snapshot contract
- monetization foundation from `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`: plan/version/price/entitlement catalog migrations as dependency order permits, test/dev full-access seed configuration, canonical subscription/error/event contracts, and no hardcoded production FCFA prices
- mobile/web/desktop localization bootstrap with offline-safe bundled French resources for back-office clients
- CI baseline
- `AGENTS.md`, `PROGRESS.md`, ADR directory

### Official bootstrap procedure

For every scaffold in this milestone:

1. browse the current official framework/CLI documentation;
2. verify the exact CLI, template and flags;
3. run the official scaffold;
4. confirm the generated app boots before substantial Sugu edits;
5. adapt it into the canonical pnpm workspace without retaining nested lockfiles;
6. record official source + exact command + generated version/template + adaptations in `PROGRESS.md`.

If official documentation cannot be accessed, do not invent the command. Report the bootstrap item blocked.

Acceptance:

- mobile and web clients start from monorepo root/filter commands
- Expo, TanStack Start, pnpm/Turborepo and Supabase bootstrap commands were verified against current official docs and logged in `PROGRESS.md`; Electron Forge is likewise verified/logged if desktop is scaffolded in Milestone 0
- no first-party app uses an unofficial starter/boilerplate and no app was hand-scaffolded from agent memory when an official scaffold exists
- local Supabase starts from the same repository
- root Turborepo lint/typecheck/test baseline passes
- one root lockfile exists and frozen install works
- Sugu naming is used consistently in canonical app/package metadata
- localization initializes in all three app boundaries without importing platform-specific code into domain packages
- French critical-flow resource checks and locale/formatting unit tests pass
- workspace cycles are rejected
- no application imports another application
- generated Supabase types have one shared package destination
- no service secrets in clients
- monetization contracts/types compile and tests prove entitlement interpretation without depending on final price amounts

---

## 5. Milestone 1 — Tenancy, Auth and Merchant Setup

Database:

- profiles
- merchants
- memberships
- branches
- merchant subscriptions
- merchant entitlement overrides
- subscription events
- resolved merchant entitlement snapshot/view/function
- RLS helpers/policies

Mobile:

- phone OTP sign-in
- merchant selector
- merchant onboarding
- session restore

Web:

- same merchant identity/membership

Tests:

- Merchant A/B isolation suite
- merchant cannot mutate plan/price/entitlement catalog
- manual pilot plan assignment and entitlement resolution
- downgrade/limit preservation rules

Acceptance:

- one user can belong to multiple merchants
- switch tenant safely
- cross-tenant access denied at DB
- merchant receives one canonical server-resolved entitlement snapshot
- pilot plan assignment gates server commands without plan-name checks

---

## 6. Milestone 2 — Shared Catalog

Database:

- categories
- products
- variants
- images
- public catalog projection

Mobile:

- list/search/create/edit/archive
- image upload

Web/front office:

- reads same product data
- only published fields customer-visible

Acceptance:

- product created in mobile appears front office without duplicate write

---

## 7. Milestone 3 — Inventory Ledger

Database:

- levels
- movements
- reservations
- adjustment RPC

Mobile:

- stock list
- stock detail/movements
- adjustment flow
- low-stock state

Tests:

- ledger invariants
- role restrictions
- idempotent adjustment

Acceptance:

- stock cannot be changed without movement record

---

## 8. Milestone 4 — In-store Sales + Payments

Before Orange implementation, re-verify the current official Orange Money API documentation and onboarding contract per `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md` and `29_ORANGE_MONEY_API_INTEGRATION.md`.

Database:

- customers
- orders/items/history
- payments
- Orange Money provider connections/attempts/events
- provider reconciliation/idempotency constraints
- complete-sale RPC
- audit/events

Mobile:

- sale builder
- customer attach/create
- cash/manual payment capture
- integrated Orange Money initiation/status UX when current Orange app flow supports it
- receipt summary

Offline:

- SQLite local catalog/customer/order subset
- durable sale outbox
- reconnect retry

Acceptance:

- offline sale survives app restart and syncs exactly once
- Orange provider payment can never succeed from client return state alone
- duplicate Orange reconciliation cannot double-credit payment/order balance

---

## 9. Milestone 5 — WhatsApp Order Integration

Backend/front office:

- account mapping
- webhook ingestion/idempotency
- carts/order creation
- integration job queue

Shared order commands:

- confirm
- cancel
- prepare/ready
- fulfill

Mobile:

- WhatsApp orders inbox/detail
- push/deep link

Acceptance:

- WhatsApp order appears in mobile
- confirmation reserves inventory
- fulfillment deducts once
- cancellation releases reservation
- customer notification failure does not roll back order

---

## 10. Milestone 6 — Purchasing + Stock Counts

- suppliers
- purchase orders/items
- receive RPC
- stock counts/items/apply RPC
- transfer feature if multi-branch is enabled

Acceptance:

- purchase receiving updates on-hand through ledger
- count differences become explicit adjustments

---

## 11. Milestone 7 — Expenses + Cash

- expense categories/expenses
- receipt upload
- cash sessions/movements
- dashboard reconciliation

Acceptance:

- cash sale/expense flows reconcile expected vs actual close

---

## 12. Milestone 8 — Reporting and Analytics

Implement metric definitions first.

- daily/monthly summaries
- channel sales
- product/category performance
- payment mix
- receivables
- expenses
- stock value/low stock
- WhatsApp funnel

Prefer SQL views/RPC aggregations over downloading raw rows.

Acceptance:

- fixture-based reconciliation tests prove totals

---

## 13. Milestone 9 — Staff, Permissions and Hardening

- invitation flow
- role management
- capability checks
- audit logs UI where useful
- rate/error hardening
- retention/privacy cleanup
- operational dashboards
- release runbook

Acceptance:

- each seeded role passes allow/deny matrix tests

---

## 14. Milestone 10 — SaaS Platform Ops / Billing Automation

The **monetization foundation itself is already required in Milestones 0–1** by `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`. Milestone 10 does not postpone plans/entitlements/subscription architecture.

After core commerce works, extend the foundation with:

- self-serve subscription/upgrade UX if commercially required
- billing-provider adapter and verified webhook reconciliation
- automated billing-state transitions
- platform subscription/support diagnostics
- integration health
- operational feature-flag administration

Do not entangle billing provider specifics with merchant order/payment domain.

---

## 15. Feature Definition of Done

A feature is done only when applicable items are complete:

- schema/migration
- RLS
- server invariant/transaction
- generated types
- repository/hooks
- UI states
- localization strings
- offline behavior or explicit online-only rule
- tests
- analytics event/metric impact reviewed
- audit requirement reviewed
- `PROGRESS.md` updated
- `CHANGELOG.md` updated

---

## 16. Bug-fix protocol

1. Reproduce.
2. Add regression test if feasible.
3. Fix root cause.
4. Run nearby suite.
5. Check multi-tenant/security effect.
6. Check offline/idempotency effect if mutation-related.
7. Update progress file.

Avoid broad refactors inside urgent bug fixes unless required.

---

## 17. Architectural decision triggers

Create ADR when choosing/changing:

- local sync engine
- NativeWind major/pre-release upgrade
- costing method
- public image bucket strategy
- register-level cash model
- Electron packaging toolchain if deviating from Forge
- desktop primary OS/support matrix
- desktop local secure-storage mechanism if deviating from Electron safeStorage
- desktop sync-engine replacement
- payment provider
- queue technology
- customer deduplication policy
- tax model
- multi-branch fulfillment selection

Do not create ADRs for ordinary component naming or trivial implementation choices.

---

## 18. Agent prohibitions

The agent must not:

- disable RLS to “make it work”
- put service role secret in client
- mutate stock directly
- use floating point for money
- create a second order table for POS
- create a second catalog for WhatsApp
- treat Realtime as guaranteed event processing
- add arbitrary `any`/type assertions to silence errors
- mark failed integration job as successful
- swallow sync conflicts
- silently delete historical financial/inventory data
- rewrite already-applied migrations
- add large dependencies without justification
- perform unrelated redesign/refactor during feature task

---

## 19. Suggested first Codex prompt

Use this after placing docs in the repository:

> Read `AGENTS.md`, `docs/00_README.md`, `docs/25_MONOREPO_ARCHITECTURE.md`, `docs/27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md`, and `docs/26_BRAND_AND_LOCALIZATION.md` first, then read every canonical document relevant to the next incomplete milestone. During Milestone 0, before running any Expo, TanStack Start, Electron Forge, pnpm/Turborepo or Supabase initialization command, search the current official maintainer documentation, verify the exact supported CLI/template/flags, use that official scaffold path, and record the source plus exact executed command in `docs/PROGRESS.md`; do not scaffold from memory or use an unofficial boilerplate when an official scaffold exists. At minimum also read `docs/10_FEATURE_PRIORITY_MATRIX.md`, `docs/11_PERMISSIONS_MATRIX.md`, `docs/12_DOMAIN_COMMANDS_AND_ERRORS.md`, `docs/20_REQUIREMENTS_TRACEABILITY.md`, and `docs/21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md` when the milestone touches commerce. Inspect the current repository, latest migrations/generated types, and `docs/PROGRESS.md`. Implement only the next incomplete milestone, beginning with the smallest vertical slice. Do not bypass RLS or transactional domain rules. Add migrations and invariant/security tests first where needed, regenerate Supabase types, then implement repository/command/UI code. Run relevant checks and update `docs/PROGRESS.md` and `docs/CHANGELOG.md` with exactly what was completed and any limitations. Do not start P1/P2/Future scope unless explicitly tasked, and do not start the next milestone until current acceptance criteria are fully met. Use canonical Sugu/Sugu OS/Sugu Business/Sugu Commerce naming and route all implemented user-facing production copy through the shared localization architecture. When implementing desktop, read `23_DESKTOP_BACK_OFFICE_ELECTRON.md` and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` and reuse canonical business packages rather than copying mobile logic.


## 20. Expanded milestone scope from v2 specification

The earlier milestone sequence remains valid, with the following required clarifications.

### Milestone 2 — Catalog additions

Include unit of measure and fractional-quantity policy in schema/forms. Do not implement P1 barcode hardware yet, but preserve barcode fields.

### Milestone 4 — Sales additions

MVP includes partial/full merchandise return and refund domain model/command after the base sale flow is stable. Specialized exchange UX is P1. Receipt view/share/re-render is MVP; thermal printing is P1.

### Milestone 5 — Front-office completeness

Milestone 5 is not complete with webhook/order ingestion alone. It also requires MVP items from `09_WHATSAPP_COMMERCE_UX.md` and `15_DELIVERY_AND_FULFILLMENT.md`:

- public merchant storefront
- catalog/product detail
- cart
- guest checkout
- pickup
- merchant delivery baseline
- secure customer order-status link
- transactional customer messages
- mobile order inbox and shared status propagation

### Milestone 8 — Reporting

Implement metric formulas exactly as `13_REPORTING_METRICS.md` and add fixture-based correctness tests.

### Milestone 9 — Authorization

Seed/default capabilities from `11_PERMISSIONS_MATRIX.md`. UI permission checks are not sufficient; test server enforcement.

### Milestone 10 — SaaS billing automation

MVP foundation already includes versioned plans/prices, entitlements/limits, subscription lifecycle states, manual pilot assignment, server-side gating, downgrade preservation and offline entitlement snapshots. Milestone 10/P1 adds external billing automation, self-serve commercial flows and operational diagnostics. Trial/grace/suspension **states and manual policy behavior exist in MVP**; provider-driven transitions are P1.

### Pricing/tax/receipt arithmetic

During Milestone 4 and any checkout work, implement totals/discount allocation/tax snapshots/order numbering according to `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`. Monetary arithmetic tests are release-blocking.

## 21. P1 milestone sequence

After MVP production acceptance, recommended P1 order:

### P1-A — Merchant migration and operational speed

- product/customer/opening inventory import
- opening customer balances
- camera barcode scanning
- external scanner support where practical
- thermal receipt printer adapter

### P1-B — Credit and supplier finance

- customer due dates/limits/statements/reminders
- supplier payments/balances/statements
- cash variance approval

### P1-C — Exchanges and multi-branch operations

- exchange workflow
- operational transfer UI
- multiple pickup branches
- delivery zones / third-party adapter when needed

### P1-D — Marketing and growth

- customer segments
- campaign lifecycle
- consent/suppression
- abandoned-cart/back-in-stock triggers

### P1-E — SaaS billing automation and support

- subscription billing adapter
- verified billing webhooks/reconciliation
- automated trial/grace/past-due/suspension transitions
- self-serve checkout/upgrade/downgrade UX where required
- usage metering/materialization optimizations where needed at scale
- platform support diagnostics


### P1-F — Electron desktop back office

Implement `23_DESKTOP_BACK_OFFICE_ELECTRON.md` and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` after the earlier P1 operational foundations needed by desktop (or earlier only if explicitly promoted).

Deliver in vertical slices:

1. Electron/Forge shell + secure BrowserWindow/preload contract.
2. Auth/merchant selection + shared domain/query packages.
3. Main-process SQLite + migrations + durable command outbox.
4. Dashboard/catalog/inventory desktop parity.
5. Keyboard-first POS + payments/receipts + offline sync.
6. Orders/WhatsApp fulfillment parity.
7. Customers/purchasing/expenses/cash/reporting parity.
8. Native file import/export.
9. HID scanner + system/thermal print adapter.
10. Windows x64 packaging/signing/updater/diagnostics and desktop release suite.

Acceptance is defined by `23_DESKTOP_BACK_OFFICE_ELECTRON.md` section 22 and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` CI/release gates.

## 22. Agent scope rule

The agent must use `10_FEATURE_PRIORITY_MATRIX.md` to avoid premature work. Do not implement P1/P2/Future features during an MVP milestone merely because schema extension points are documented, unless the current task explicitly requests them.

## 23. Completeness gate

Before coding a feature, verify all applicable rows/questions in `20_REQUIREMENTS_TRACEABILITY.md`. Before marking done, verify the feature has:

- product acceptance criteria
- canonical data model
- named command or safe CRUD boundary
- permission/capability
- error behavior
- offline policy
- analytics/report implications where relevant
- unit/integration/RLS/E2E tests appropriate to risk
- progress/changelog update

### Orange Money requirement for Milestone 5

Sugu Commerce Orange Money checkout is a required MVP implementation target. Complete sandbox/test integration even if production activation is externally blocked by Orange Mali onboarding. Production activation remains a human-controlled gate. The agent must not replace Orange Money with a different provider without an ADR/product change.
