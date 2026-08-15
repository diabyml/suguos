# Sugu OS for Mali

**Unified product specification for Sugu Business (mobile + desktop back office) + Sugu Commerce (WhatsApp-first front office)**

Document date: 2026-08-09
Status: Complete v6 implementation specification — Sugu brand + localization + monorepo + monetization foundation
Primary audience: Codex / AI coding agents, technical founders, engineers, QA

---

## 1. Product definition

Sugu OS for Mali is a single multi-tenant commerce operating system with three coordinated surfaces:

- **Sugu Business Mobile — Back Office:** React Native/Expo phone-first inventory, in-store/manual sales, procurement, expenses, cash, staff, reporting, customer accounts, stock counts and operational alerts.
- **Sugu Business Desktop — Back Office:** Electron desktop/laptop client for keyboard-heavy POS, dense inventory/purchasing/reporting, desktop printing/scanning, file import/export and the same back-office domains.
- **Sugu Commerce — Front Office:** TanStack Start customer discovery, product browsing, chat-assisted selling, carts, WhatsApp order capture, customer updates, marketing/retention workflows and customer-facing order status.

**Brand hierarchy:** company = **Sugu**; platform = **Sugu OS**; merchant back office = **Sugu Business**; customer/WhatsApp front office = **Sugu Commerce**. See `26_BRAND_AND_LOCALIZATION.md`.

They are **not separate systems**. They share one merchant identity, one catalog, one inventory ledger, one customer graph, one order model, one payment model and one analytics model.

> Product rule: if a fact changes in one surface, the other surface must see the same fact without reconciliation or manual duplication.

---

## 2. Core product principles

1. **One source of truth.** Supabase/Postgres is canonical for shared business state.
2. **Multi-tenant by design.** Every merchant-owned row is tenant-scoped and protected by RLS.
3. **Offline-capable back office.** Core boutique operations must remain useful during weak or unavailable internet.
4. **Append-only financial and inventory history.** Never “fix” stock, payments or cash by overwriting history.
5. **Multi-device back office.** Mobile remains phone-first for daily shop operations; Electron desktop adds keyboard/large-screen workflows without forking business logic.
6. **WhatsApp-first for customers.** The customer should not need to install an app to buy from a merchant.
7. **XOF-native.** Store money as integer minor units; do not use floating point for money.
8. **Low-friction onboarding.** A merchant should create a store, add products and start selling with minimal setup.
9. **Agent-friendly codebase.** Clear boundaries, typed contracts, deterministic migrations, tests and maintained progress docs.
10. **No duplicated domain logic in UI.** Critical transitions run in transactional database functions or trusted server functions.
11. **Localization from day one.** `fr-ML` is the complete MVP UI/default locale; `bm-ML` is P1, with all user-facing copy routed through shared localization infrastructure from Milestone 0.
12. **Monetization capability from day one.** Build plans, versioned prices, entitlements, subscription state and server-side feature gating now; tune actual FCFA price points later. Orange Money is the canonical first Mali payment provider; see `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` and `29_ORANGE_MONEY_API_INTEGRATION.md`.

---

## 3. Technology baseline

### Mobile back office

- React Native via Expo
- Expo Router for navigation
- TypeScript strict mode
- NativeWind stable channel for styling
- TanStack Query for server-state orchestration
- TanStack Form for forms/validation orchestration
- Expo SQLite for durable local/offline data
- Supabase JS client for Auth, Database, Storage and Realtime
- Expo Notifications for push delivery

### Desktop back office

- Electron
- Electron Forge by default for packaging/distribution
- React + TypeScript strict mode
- TanStack Router
- TanStack Query
- TanStack Form
- TanStack Table
- Tailwind CSS
- shadcn/ui
- SQLite local/offline store owned by Electron main process
- secure typed preload/contextBridge APIs for desktop capabilities
- Supabase JS client for Auth, Database, Storage and Realtime

### Web/front office

- TanStack Start
- TanStack Router
- TanStack Query
- TanStack Form
- TanStack Table for dense admin/reporting tables
- Tailwind CSS
- shadcn/ui
- TypeScript strict mode
- Supabase JS client

### Backend

- Supabase Postgres
- Supabase Auth
- Row Level Security everywhere on exposed business tables
- Supabase Storage
- Supabase Realtime for selected live-update use cases
- Supabase Edge Functions for secrets, webhooks and external integrations
- SQL/RPC functions for multi-row transactional domain commands

### Shared localization

- i18next core + react-i18next where appropriate
- `expo-localization` for mobile device-locale detection
- JavaScript `Intl` for dates, quantities, numbers and currency
- shared `@sugu/i18n` workspace for locale identifiers, translation resources, formatting helpers and resource tests
- `fr-ML` complete at MVP; `bm-ML` complete/human-reviewed at P1

See `26_BRAND_AND_LOCALIZATION.md`.

### Important UI rule

`shadcn/ui` is for React web surfaces. Do not import DOM/Radix-based shadcn components into native React Native screens. Mobile should use NativeWind with native primitives and a small internal component system that mirrors the same design tokens.

---

## 4. Canonical monorepo

```text
sugu-os/
├─ apps/
│  ├─ sugu-business-mobile/                 # Expo + React Native + NativeWind
│  ├─ sugu-business-desktop/                # Electron + React + TanStack + shadcn/ui
│  └─ sugu-commerce-web/           # TanStack Start front office
├─ packages/
│  ├─ domain/                          # pure domain types/rules/state machines
│  ├─ contracts/                       # commands, DTOs, events, canonical errors
│  ├─ validation/                      # portable runtime validation schemas
│  ├─ authz/                           # merchant-role capabilities and pure authorization helpers
│  ├─ entitlements/                    # Sugu plan entitlements, limits and client-safe snapshots
│  ├─ supabase-types/                  # single generated DB type package
│  ├─ data-access/                     # injected-client query/RPC helpers
│  ├─ query-keys/                      # TanStack Query key factories
│  ├─ sync-core/                       # offline envelopes/idempotency/conflict contracts
│  ├─ analytics/                       # canonical metric helpers
│  ├─ i18n/                            # locale config/resources/formatters
│  ├─ design-tokens/                   # platform-neutral tokens
│  ├─ ui-web/                          # shallow DOM primitives shared when justified
│  ├─ ui-native/                       # shallow native primitives shared when justified
│  ├─ test-fixtures/
│  ├─ eslint-config/
│  └─ typescript-config/
├─ supabase/
│  ├─ migrations/
│  ├─ functions/
│  ├─ tests/
│  ├─ seed.sql
│  └─ config.toml
├─ docs/
├─ scripts/
├─ AGENTS.md
├─ package.json
├─ pnpm-workspace.yaml
├─ pnpm-lock.yaml
├─ turbo.json
└─ README.md
```

**Repository decision:** this structure is mandatory for the unified Sugu OS implementation. Use **pnpm workspaces + Turborepo**, one root `pnpm-lock.yaml`, and `workspace:*` for first-party package dependencies. Applications never import another application's source; portable business meaning moves into declared packages, while platform UI/native code stays app-local. The detailed dependency graph, task graph, CI behavior, environment ownership and deployment rules are defined in `25_MONOREPO_ARCHITECTURE.md`. A future departure requires an ADR.

---

## 5. Canonical ownership boundaries

| Domain | Canonical owner | Sugu Business Mobile | Sugu Business Desktop | Sugu Commerce |
|---|---|---:|---:|---:|
| Merchant / branch | Shared backend | Yes | Yes | Yes |
| Staff / roles | Shared backend | Yes | Yes | Limited |
| Catalog | Shared backend | Manage | Manage | Read/publish |
| Inventory | Shared backend | Manage | Manage | Availability only |
| Customers | Shared backend | Manage | Manage | Create/update from conversations/orders |
| Orders | Shared backend | Manage/fulfill | Manage/fulfill | Create/update front-office stages |
| Payments | Shared backend | Record/refund | Record/refund | Initiate/observe when applicable |
| Expenses | Back-office domain | Yes | Yes | No |
| Purchasing | Back-office domain | Yes | Yes | No |
| Cash sessions | Back-office domain | Yes | Yes | No |
| WhatsApp conversations | Front-office domain | Read selected context | Read selected context | Yes |
| Campaigns/templates | Front-office domain | Optional visibility | Optional/admin | Yes |
| Analytics | Shared derived domain | Yes | Yes | Yes |
| Platform subscription | Shared platform domain | Yes | Yes | Yes |

---

## 6. Documentation map

- `01_PRODUCT_REQUIREMENTS.md` — personas, scope, features, flows, KPIs and acceptance requirements.
- `02_TECHNICAL_ARCHITECTURE.md` — system topology, code boundaries, API/RPC rules, folder conventions and performance.
- `03_DATA_MODEL_AND_RLS.md` — database entities, state machines, constraints, indexes and tenant security policy.
- `04_MOBILE_BACK_OFFICE.md` — mobile information architecture, screens, offline UX and module-level requirements.
- `05_WHATSAPP_FRONT_OFFICE_INTEGRATION.md` — shared order/catalog/inventory behavior and WhatsApp event integration.
- `06_OFFLINE_SYNC_AND_EVENTS.md` — local SQLite, outbox, idempotency, conflict resolution and domain events.
- `07_TESTING_SECURITY_OPERATIONS.md` — test strategy, security baseline, observability, backup and incident expectations.
- `08_AGENT_EXECUTION_PLAN.md` — milestones, Definition of Done, coding-agent workflow and implementation order.
- `09_WHATSAPP_COMMERCE_UX.md` — complete public storefront, cart, checkout and customer order-status UX.
- `10_FEATURE_PRIORITY_MATRIX.md` — canonical MVP/P1/P2/Future/Non-goal scope authority.
- `11_PERMISSIONS_MATRIX.md` — role-to-capability defaults, branch scope and approval thresholds.
- `12_DOMAIN_COMMANDS_AND_ERRORS.md` — canonical transactional commands, invariants, idempotency and error codes.
- `13_REPORTING_METRICS.md` — exact definitions/formulas for sales, profit, inventory, cash and funnel metrics.
- `14_NOTIFICATIONS_AND_MESSAGING.md` — merchant push, transactional WhatsApp and P1 campaign/consent rules.
- `15_DELIVERY_AND_FULFILLMENT.md` — pickup, merchant delivery, branch assignment and logistics states.
- `16_IMPORT_EXPORT_AND_MIGRATION.md` — CSV imports, opening balances, portable exports and legacy migration.
- `17_PLATFORM_ADMIN_AND_SUBSCRIPTIONS.md` — SaaS plans, entitlements, admin/support and subscription lifecycle.
- `18_FUTURE_FEATURES.md` — explicit extension boundaries and non-MVP roadmap.
- `19_API_AND_DATA_CONTRACTS.md` — DTO, repository, pagination, money/quantity and public projection contracts.
- `20_REQUIREMENTS_TRACEABILITY.md` — feature-to-data/UX/security/test matrix and completeness gate.
- `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md` — canonical price, tax, discount allocation, rounding, order-number and receipt rules.
- `22_COMPLETENESS_AUDIT.md` — final domain/agent-readiness audit and future completeness gate.
- `23_DESKTOP_BACK_OFFICE_ELECTRON.md` — Electron desktop product scope, architecture, UI, offline and parity requirements.
- `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` — Electron process security, IPC, secure storage, packaging, updates, printing/scanning and desktop release gates.
- `25_MONOREPO_ARCHITECTURE.md` — canonical pnpm/Turborepo workspace layout, package dependency graph, shared-code rules, root tasks, CI and independent deployment policy.
- `26_BRAND_AND_LOCALIZATION.md` — canonical Sugu naming, workspace namespace, `fr-ML`/`bm-ML` locale roadmap, shared i18n architecture, formatting, messaging, offline and translation QA rules.
- `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md` — mandatory official-source verification for Milestone-0 app/tool initialization.
- `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` — canonical monetization architecture: versioned plans/prices, entitlements/limits, subscriptions, downgrade/grandfathering, offline entitlement leases and billing-provider boundary.
- `29_ORANGE_MONEY_API_INTEGRATION.md` — canonical Orange Money Web Payment integration for Mali: merchant/customer payments, Sugu subscription renewals, OAuth/secrets, reconciliation, idempotency, onboarding constraints and production gates.
- `AGENTS.md` — concise mandatory operating rules for coding agents.
- `PROGRESS.md` — progress ledger template that agents must maintain.

---

## 7. Definition of “integrated Sugu OS”

The system is not considered integrated merely because all surfaces use Supabase. Integration is complete only when:

1. The same merchant and staff identity is used across surfaces.
2. Product edits become front-office catalog changes without re-entry.
3. WhatsApp orders appear in the back office as normal orders.
4. Back-office stock changes affect front-office availability.
5. Order confirmation/cancellation/fulfillment follows one shared state machine.
6. Payments and refunds affect the same order balances.
7. Analytics combine all channels without double-counting.
8. RLS prevents cross-merchant access from every client.
9. Webhooks and retries are idempotent.
10. Offline mobile mutations safely converge after reconnection.
11. Desktop uses the same tenant/domain commands and can perform its specified offline flows without creating a parallel business system.
12. Desktop privileged capabilities are isolated behind secure Electron main/preload boundaries.
13. All implemented production UI uses canonical Sugu naming and shared localization keys; French launch copy works offline and machine/domain contracts never depend on translated strings.

---

## 8. Versioning policy

Do not copy version numbers from this document into package manifests blindly. At implementation time:

1. Start from the current stable Expo/React Native baseline.
2. Use `npx expo install` for Expo-managed native dependencies.
3. Use stable TanStack packages compatible with the selected React version.
4. Use the latest stable NativeWind release, not a pre-release, unless an ADR explicitly approves it.
5. Use the current stable Electron release compatible with the selected desktop target; follow current official Electron security guidance.
6. Lock exact resolved versions in the package manager lockfile.
7. Use pnpm workspaces with one root lockfile and Turborepo for repository task orchestration.
8. First-party internal dependencies use `workspace:*`; workspace cycles are forbidden.
9. Any major upgrade after initial bootstrap requires an ADR plus smoke/regression testing.

---

## 9. Non-goals for MVP

- Full accounting/general ledger.
- Payroll.
- Complex ERP manufacturing/BOM.
- Marketplace aggregation across merchants.
- Customer native mobile app.
- AI autonomy that can send messages, alter prices or move money without explicit merchant-approved rules.
- Multi-country tax/accounting compliance engine.
- Heavy BI warehouse before transactional metrics are correct.

These can be added later without contaminating the core commerce model.


## 10. Specification authority order

When documents appear ambiguous, use this order:

1. `26_BRAND_AND_LOCALIZATION.md` for canonical company/product naming and localization behavior.
2. `10_FEATURE_PRIORITY_MATRIX.md` for whether/when a feature is built.
3. `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` for Sugu plans, versioned prices, entitlements/limits, subscriptions and downgrade/grandfathering.
4. `29_ORANGE_MONEY_API_INTEGRATION.md` for Orange Money provider behavior, payment confirmation/reconciliation, credentials, merchant onboarding and provider-specific production gates.
5. `11_PERMISSIONS_MATRIX.md` for merchant-role authorization policy.
6. `12_DOMAIN_COMMANDS_AND_ERRORS.md` for transactional behavior and errors.
7. `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md` for merchant commerce monetary calculations, taxes, discounts and receipts.
8. `03_DATA_MODEL_AND_RLS.md` for persistence/tenant boundaries.
9. `01_PRODUCT_REQUIREMENTS.md`, `04_MOBILE_BACK_OFFICE.md`, and `09_WHATSAPP_COMMERCE_UX.md` for user behavior.
10. `06_OFFLINE_SYNC_AND_EVENTS.md` for offline/retry/conflict behavior.
11. `07_TESTING_SECURITY_OPERATIONS.md` for security/release gates.
12. `20_REQUIREMENTS_TRACEABILITY.md` as the completeness checklist.
13. `23_DESKTOP_BACK_OFFICE_ELECTRON.md` and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` for desktop-specific rules.
14. `25_MONOREPO_ARCHITECTURE.md` for repository/package/task/dependency boundaries.

An agent must not resolve a genuine product-policy conflict by guessing. Record it as a decision/blocker in `PROGRESS.md`; however, minor implementation choices that preserve these contracts do not require product clarification.


## Milestone 0 bootstrap authority

`27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md` is canonical for framework/tool initialization. Coding agents must search current official maintainer documentation immediately before scaffolding Expo mobile, TanStack Start web, Electron Forge desktop, pnpm/Turborepo root tooling or Supabase CLI setup, and must log the exact official source and command in `PROGRESS.md`.
