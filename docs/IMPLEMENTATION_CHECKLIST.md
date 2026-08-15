# Implementation Checklist

Use with `10_FEATURE_PRIORITY_MATRIX.md` and `20_REQUIREMENTS_TRACEABILITY.md`. Items marked P1/P2 are not MVP blockers unless explicitly promoted.

## Foundation
- [ ] `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md` read before any scaffold command
- [ ] current official Expo docs searched/verified before mobile initialization; source + exact command logged
- [ ] current official TanStack Start docs searched/verified before web initialization; source + exact command logged
- [ ] current official Electron Forge docs searched/verified before desktop initialization when desktop is scaffolded; source + exact command logged
- [ ] current official pnpm/Turborepo docs searched/verified before monorepo bootstrap; source + exact command logged
- [ ] current official Supabase CLI docs searched/verified before local backend initialization; source + exact command logged
- [ ] no unofficial boilerplate used when an official scaffold/template exists
- [ ] generated apps smoke-tested before major Sugu customization
- [ ] pnpm/Turborepo monorepo created per `25_MONOREPO_ARCHITECTURE.md`
- [ ] root `pnpm-workspace.yaml` includes `apps/*` and `packages/*`
- [ ] exactly one root `pnpm-lock.yaml`
- [ ] root `turbo.json` task graph configured
- [ ] internal first-party dependencies use `workspace:*`
- [ ] workspace cycles fail validation/CI
- [ ] no application imports another application
- [ ] package public exports/boundaries established
- [ ] Expo mobile app boots
- [ ] TanStack Start web app boots
- [ ] Supabase local environment works
- [ ] CI baseline
- [ ] Shared domain/contracts/validation/authz packages as needed
- [ ] `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` read before feature/package design
- [ ] `@sugu/entitlements` package created with stable entitlement IDs/value/snapshot types
- [ ] plan/version/price/entitlement catalog migrations created without final price constants
- [ ] test/dev full-access plan uses real entitlement resolution path
- [ ] Generated Supabase types have single `packages/supabase-types` destination
- [ ] shared sync/query-key/data-access boundaries created only where justified
- [ ] web/native design-token/UI boundaries do not cross runtimes
- [ ] Environment/secrets separation

## Security / tenancy
- [ ] Merchants
- [ ] Memberships
- [ ] Branches
- [ ] RLS helpers/policies
- [ ] RLS cross-tenant tests
- [ ] Storage policies
- [ ] Capability enforcement
- [ ] Branch-scoped authorization
- [ ] Sensitive action audit

## Merchant/storefront setup
- [ ] Merchant profile/logo
- [ ] Default branch
- [ ] Public storefront slug/profile
- [ ] Opening hours/closed state
- [ ] Fulfillment settings
- [ ] Negative-stock policy
- [ ] Customer-credit policy

## Catalog
- [ ] Categories
- [ ] Products
- [ ] Variants
- [ ] Images
- [ ] Unit of measure
- [ ] Fractional quantity rule
- [ ] SKU/barcode fields
- [ ] Mobile CRUD
- [ ] Public catalog projection
- [ ] Front-office shared catalog read
- [ ] Product archive/history protection
- [ ] Camera barcode scan (P1)
- [ ] Product import (P1)

## Inventory
- [ ] Inventory levels
- [ ] Stock movement ledger
- [ ] Reservations
- [ ] Adjustment command
- [ ] Low-stock UI/alerts
- [ ] Negative-stock enforcement
- [ ] Stock count/apply
- [ ] Transfer schema
- [ ] Transfer operational UI (P1)
- [ ] Invariant/idempotency tests

## Sales / POS
- [ ] Customers
- [ ] Orders/items/history
- [ ] Payments
- [ ] Complete-sale command
- [ ] Mobile sale builder
- [ ] Draft sale
- [ ] Discounts/approval thresholds
- [ ] Tax profile/price mode
- [ ] Deterministic total/rounding tests
- [ ] Order-discount allocation
- [ ] Partial/multiple payment
- [ ] Merchant payment-method configs
- [ ] Customer balance due
- [ ] Receipt view/share/re-render
- [ ] Concurrency-safe human order number
- [ ] Offline SQLite outbox
- [ ] Duplicate retry tests
- [ ] Thermal printing (P1)

## Returns / refunds / exchanges
- [ ] Returns table/items
- [ ] Return command
- [ ] Return quantity cap
- [ ] Restock/damaged/discard behavior
- [ ] Refund command/limits
- [ ] Return/refund mobile flow
- [ ] Exchange linked replacement order (P1)

## WhatsApp / front office
- [ ] Account mapping
- [ ] WhatsApp connect/reconnect/health state
- [ ] Webhook verification
- [ ] Webhook idempotency
- [ ] Conversations/messages
- [ ] Public storefront
- [ ] Product detail/search
- [ ] Cart
- [ ] Guest checkout
- [ ] Shared order creation
- [ ] Customer order-status link
- [ ] Confirm/cancel/prepare/ready/fulfill commands
- [ ] Transactional notification jobs
- [ ] Mobile order inbox
- [ ] Public projection/privacy tests

## Fulfillment
- [ ] Fulfillment type/branch snapshot
- [ ] Pickup flow
- [ ] Merchant delivery flow
- [ ] Delivery fee
- [ ] Address privacy
- [ ] Fulfillment status commands
- [ ] No split-branch fulfillment
- [ ] Delivery zones (P1)
- [ ] Third-party delivery adapter (P1)

## Customer receivables
- [ ] Outstanding balance
- [ ] Later payment against order
- [ ] Customer ledger/audit
- [ ] Due dates (P1)
- [ ] Credit limits (P1)
- [ ] Statement/overdue filter (P1)
- [ ] Payment reminder (P1)

## Purchasing / suppliers
- [ ] Suppliers
- [ ] Purchase orders/items
- [ ] Partial receive command
- [ ] Purchase-receipt stock movements
- [ ] Supplier payments (P1)
- [ ] Supplier allocations/balance (P1)
- [ ] Supplier statement (P1)

## Expenses / cash
- [ ] Expense categories/expenses
- [ ] Receipt upload
- [ ] Offline expense idempotency
- [ ] Cash sessions
- [ ] Cash in/out
- [ ] Expected/actual close
- [ ] Variance
- [ ] Variance approval threshold (P1)

## Reporting
- [ ] Sales metrics per canonical formulas
- [ ] Channel/product/category reports
- [ ] Gross profit estimate with cost coverage
- [ ] Payment mix
- [ ] Receivables
- [ ] Expenses
- [ ] Stock valuation/low stock
- [ ] WhatsApp funnel
- [ ] CSV exports
- [ ] Fixture-based correctness tests

## Messaging / campaigns
- [ ] Transactional message queue
- [ ] Merchant push notifications
- [ ] Dedupe/retry/status
- [ ] Marketing consent/suppression
- [ ] Customer segments (P1)
- [ ] Campaign lifecycle (P1)
- [ ] Template/provider mapping (P1)
- [ ] Triggered campaigns with cooldown (P1)

## Import / export / migration
- [ ] CSV report export
- [ ] Legacy mapping/reconciliation plan if needed
- [ ] Import job model (P1)
- [ ] Product import preview/commit (P1)
- [ ] Opening inventory ledger import (P1)
- [ ] Customer/opening balance import (P1)
- [ ] Portable merchant export (P1)

## SaaS / monetization / platform
- [ ] Plan catalog
- [ ] Plan versions
- [ ] Versioned plan prices (commercial amounts configurable/TBD)
- [ ] Entitlement definitions
- [ ] Plan-entitlement mappings
- [ ] `@sugu/entitlements` package
- [ ] Merchant subscriptions
- [ ] Merchant entitlement overrides with expiry/audit
- [ ] Subscription events/idempotency
- [ ] Manual/admin pilot plan assignment
- [ ] Server-side entitlement checks
- [ ] Quantitative usage-limit checks
- [ ] Trial/past-due/grace/suspension/cancel/expired state model
- [ ] Downgrade preserves data / over-limit state
- [ ] Price grandfathering supported
- [ ] Client-safe entitlement snapshot
- [ ] Mobile/desktop offline entitlement lease behavior
- [ ] Test/dev full-access plan uses real entitlement path
- [ ] No hardcoded public FCFA price constants in feature logic
- [ ] Feature flags
- [ ] Platform admin isolation/audit
- [ ] Billing provider integration (P1)
- [ ] Billing webhook/reconciliation tests (P1)
- [ ] Support diagnostics (P1)

## Operations / release
- [ ] Monitoring/alerts
- [ ] Webhook/job diagnostics
- [ ] Backup/recovery runbook
- [ ] Privacy/security review
- [ ] Performance checks
- [ ] Android offline/restart test
- [ ] Web public-flow E2E
- [ ] MVP priority matrix fully satisfied
- [ ] Requirements traceability gate passed
- [ ] PROGRESS.md updated
- [ ] CHANGELOG.md updated


## Electron desktop (P1)

- [ ] `apps/sugu-business-desktop` Electron/React app boots from packaged/dev shell
- [ ] Electron Forge or ADR-approved packaging tool configured
- [ ] renderer uses TanStack Router/Query/Form/Table + Tailwind/shadcn where appropriate
- [ ] context isolation enabled
- [ ] sandbox enabled
- [ ] Node integration disabled
- [ ] raw Electron/IPC APIs not exposed to renderer
- [ ] typed preload API with schema-validated IPC
- [ ] same Supabase Auth merchant membership and RLS rules
- [ ] main-process SQLite schema/migrations
- [ ] durable desktop command outbox
- [ ] offline desktop sale survives app restart and syncs exactly once
- [ ] desktop dashboard
- [ ] desktop catalog
- [ ] desktop inventory
- [ ] keyboard-first desktop POS
- [ ] desktop orders/WhatsApp fulfillment
- [ ] desktop customers/receivables
- [ ] desktop suppliers/purchasing
- [ ] desktop expenses/cash
- [ ] desktop reports/CSV export
- [ ] desktop staff/settings/diagnostics
- [ ] HID barcode scanner baseline
- [ ] receipt/system printing adapter
- [ ] thermal printer adapter
- [ ] native file import/export dialogs
- [ ] OS-backed secure session storage
- [ ] external link/navigation restrictions
- [ ] packaged artifact smoke test
- [ ] signing verification for production target
- [ ] updater safe-state/recovery test
- [ ] outbox survives supported upgrade
- [ ] desktop security assertions in CI
- [ ] desktop acceptance criteria in `23_DESKTOP_BACK_OFFICE_ELECTRON.md` all satisfied

## Brand and localization

- [ ] Company/product naming uses Sugu / Sugu OS / Sugu Business / Sugu Commerce
- [ ] Before public launch, owner confirms legal company-name/trademark/domain/app-store naming clearance for Sugu
- [ ] Repository is `sugu-os`; first-party workspace scope is `@sugu/*`
- [ ] `packages/i18n` / `@sugu/i18n` exists
- [ ] `fr-ML` is configured as canonical default/fallback locale
- [ ] Complete French resources exist for implemented MVP user-facing namespaces
- [ ] Locale-aware XOF/date/number/quantity formatting helpers are tested
- [ ] Mobile uses device locale bootstrap without making domain logic locale-dependent
- [ ] Desktop/web locale bootstrap follows platform rules
- [ ] Offline mobile/desktop critical flows render bundled French translations
- [ ] Missing-key/resource-integrity tests run in CI
- [ ] Pseudo-localization/layout-resilience check exists
- [ ] Canonical error codes map to translation keys at UI boundaries
- [ ] No permission/state-machine/business invariant branches on translated strings
- [ ] `bm-ML` remains P1 until full human-reviewed translation and critical-flow QA pass
- [ ] Customer/message locale selection follows `26_BRAND_AND_LOCALIZATION.md`

## Orange Money API

- [ ] `@sugu/payment-core` provider-neutral package
- [ ] Current official Orange Money Mali docs verified/logged
- [ ] Orange merchant/commercial settlement model confirmed before production
- [ ] Server-only Orange adapter
- [ ] OAuth/secrets handling and redaction
- [ ] Payment provider connections/attempts/events migrations + RLS
- [ ] Sugu Commerce French Orange Money checkout UX
- [ ] Payment success based only on verified provider evidence
- [ ] Callback/status polling/reconciliation idempotency
- [ ] Duplicate provider reference tests
- [ ] Failure/expiry/delayed-confirmation UX
- [ ] Manual-vs-provider payment provenance
- [ ] Refund capability accurately detected; manual fallback if unsupported
- [ ] Sugu subscription Orange Money payment remains separate from commerce payments
- [ ] Sandbox/UAT contract tests
- [ ] Production feature flag/kill switch
- [ ] Monitoring/reconciliation dashboard/alerts
