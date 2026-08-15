# Technical Architecture

## 1. System topology

```text
Customer
  |
  | WhatsApp / storefront
  v
WhatsApp Commerce Web + Integration Layer
  |                 \
  | user JWT         \ external webhooks/secrets
  v                  v
Supabase API <---- Supabase Edge Functions
  |
  | Postgres + RLS + RPC
  v
Canonical Merchant Domain
  ^                  ^
  |                  |
  | sync commands    | sync commands
  |                  |
Merchant Mobile     Merchant Desktop (Electron)
  |                  |
  |                  +-- main-process SQLite + outbox
  +-- SQLite local operational store + outbox
```

Supabase/Postgres is the remote canonical store. Mobile and desktop SQLite stores are durable operational caches/outboxes, not independent business systems. They share command/idempotency semantics but may use platform-specific storage adapters.

---

## 2. Client/server responsibility rule

### Direct client-to-Supabase is allowed for

- simple tenant-scoped reads
- simple inserts/updates that cannot violate multi-row invariants
- profile/preferences
- catalog drafts where RLS and constraints are sufficient
- subscriptions to selected realtime changes

### Postgres RPC/domain command required for

- completing a sale
- confirming/cancelling/fulfilling an order
- creating/releasing inventory reservations
- receiving a purchase order
- stock transfers
- stock adjustments
- recording/refunding payments when multiple aggregates are affected
- opening/closing cash session where expected totals are computed
- sensitive role changes

These commands must execute atomically and write audit/domain events in the same transaction.

### Edge Function required for

- WhatsApp/Meta webhook verification and ingestion
- sending WhatsApp messages/templates
- external payment-provider calls/webhooks
- secret-bearing integrations
- admin-only platform actions that must not expose service credentials
- server-side file processing later

Do not put ordinary CRUD behind Edge Functions “for architecture purity.” RLS + Postgres constraints are the default.

---

## 2A. Canonical monorepo architecture

All first-party Sugu OS code lives in one **pnpm workspaces + Turborepo monorepo**. This is an architectural requirement, not an unresolved implementation choice.

Canonical top-level boundaries:

```text
apps/
  sugu-business-mobile/
  sugu-business-desktop/
  sugu-commerce-web/
packages/
  domain/
  contracts/
  validation/
  authz/
  supabase-types/
  data-access/
  query-keys/
  sync-core/
  analytics/
  i18n/
  design-tokens/
  ui-web/
  ui-native/
  test-fixtures/
  eslint-config/
  typescript-config/
supabase/
docs/
```

Dependency direction flows from applications toward shared pure packages; packages never import from applications. Mobile cannot consume DOM packages, and web/desktop cannot consume React Native packages. Desktop privileged Electron code remains inside `apps/sugu-business-desktop` main/preload layers.

Internal dependencies use `workspace:*`, one root `pnpm-lock.yaml` is authoritative, and workspace dependency cycles are forbidden. Turborepo owns root task orchestration/caching while each package/app owns the actual scripts for build, lint, typecheck and test.

See `25_MONOREPO_ARCHITECTURE.md` for the full dependency graph, package responsibilities, Turborepo task graph, Supabase/type-generation flow, CI behavior, environment ownership, deployment independence and coding-agent rules.

---

## 2B. Shared branding and localization architecture

Canonical brand names and locale behavior are defined in `26_BRAND_AND_LOCALIZATION.md`.

The monorepo contains `packages/i18n` / `@sugu/i18n` for:

- supported locale identifiers and fallback order
- shared i18next resources/configuration
- semantic translation keys/namespaces
- portable `Intl`-based formatting helpers
- translation-resource integrity tests

Application runtimes detect the initial system/browser locale locally: mobile uses `expo-localization`; Electron may use Electron/Chromium locale information; web uses request/browser hints. Persisted user/merchant preference wins over auto-detection.

**Boundary rule:** domain/contracts/database/RLS code uses machine-readable codes and canonical numeric/date values. Localized human strings are produced only at presentation/messaging/document-rendering boundaries. Critical offline mobile/desktop translations are bundled with the application.

MVP locale is `fr-ML`; P1 adds complete human-reviewed `bm-ML`.

---

## 3. Shared TypeScript domain package

`packages/domain` is the innermost runtime-portable business package. Related shared contracts are split into the canonical workspaces defined in `25_MONOREPO_ARCHITECTURE.md`; presentation localization lives separately in `packages/i18n` and must never become a dependency of domain state machines. `packages/domain` contains:

- enums
- status transition maps
- pure money helpers
- pure inventory formulas
- permission identifiers
- event names
- domain command input/output types
- analytics metric IDs

It must not import React, Expo, DOM, Supabase client instances or UI libraries.

Example:

```ts
export type OrderChannel = 'pos' | 'manual' | 'whatsapp' | 'web'

export type OrderStatus =
  | 'draft'
  | 'pending_confirmation'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'fulfilled'
  | 'cancelled'

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ['pending_confirmation', 'fulfilled', 'cancelled'],
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['fulfilled', 'cancelled'],
  fulfilled: [],
  cancelled: [],
}
```

Server SQL remains the final authority for legal transitions; shared TS improves UX and prevents obvious invalid commands.

---

## 4. Mobile architecture

Recommended layer boundaries:

```text
src/
├─ app/                    # Expo Router routes only
├─ features/
│  ├─ auth/
│  ├─ dashboard/
│  ├─ catalog/
│  ├─ inventory/
│  ├─ sales/
│  ├─ orders/
│  ├─ customers/
│  ├─ suppliers/
│  ├─ purchases/
│  ├─ expenses/
│  ├─ cash/
│  ├─ reports/
│  └─ settings/
├─ components/             # generic native UI components
├─ data/
│  ├─ local/               # SQLite schema/repositories
│  ├─ remote/              # Supabase query/command adapters
│  └─ sync/                # outbox, pull, conflict handling
├─ lib/
│  ├─ supabase/
│  ├─ query/
│  ├─ notifications/
│  ├─ logging/
│  └─ localization/
└─ providers/
```

Rules:

- Route files are thin composition shells.
- Feature folders own screens/components/hooks for that feature.
- Database/network calls do not live directly inside presentation components.
- Mutation hooks call command/repository APIs.
- Offline-aware reads use repository/query abstractions that can resolve from local data.

---

## 5. Desktop architecture

Electron is a third client of the canonical Sugu OS backend.

Recommended structure:

```text
apps/sugu-business-desktop/src/
├─ main/
│  ├─ app/                    # lifecycle/windows
│  ├─ ipc/                    # validated channel handlers
│  ├─ local-db/               # SQLite + migrations
│  ├─ sync/                   # outbox worker
│  ├─ printing/               # receipt/hardware adapters
│  ├─ files/                  # import/export dialogs
│  ├─ secure-storage/         # OS-backed secret persistence
│  └─ updates/                # updater lifecycle
├─ preload/
│  ├─ index.ts                # contextBridge surface
│  └─ contract.ts             # typed renderer-facing API
└─ renderer/
   ├─ routes/
   ├─ features/
   ├─ components/ui/
   ├─ data/
   └─ lib/
```

Rules:

- renderer uses React + TanStack Router/Query/Form/Table + Tailwind/shadcn/ui
- `nodeIntegration=false`, context isolation and sandboxing are mandatory production defaults
- Electron APIs are not imported into renderer feature code
- preload exposes narrow typed capabilities, never raw `ipcRenderer`
- main process owns SQLite/filesystem/printing/secure storage/updater work
- long CPU/blocking work must not block Electron main/UI thread
- authenticated renderer data access uses the same RLS-safe Supabase patterns as web; service credentials never ship in desktop
- canonical business mutations still use Postgres RPC/domain commands
- desktop offline command envelopes reuse the same shared domain contracts as mobile

See `23_DESKTOP_BACK_OFFICE_ELECTRON.md` and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md`.

---

## 6. Web/front-office architecture

Recommended:

```text
src/
├─ routes/                 # TanStack Router/Start routes
├─ features/
│  ├─ commerce/
│  ├─ conversations/
│  ├─ carts/
│  ├─ orders/
│  ├─ catalog/
│  ├─ customers/
│  ├─ campaigns/
│  └─ settings/
├─ components/ui/          # shadcn/ui-owned code
├─ server/                 # server functions where useful
├─ lib/supabase/
└─ integrations/whatsapp/
```

Use TanStack Query for remote async state; use route loaders/search params where navigation state belongs in URLs. Use TanStack Form for non-trivial forms. Use TanStack Table for data-heavy reporting/admin screens, not for simple lists.

---

## 7. Data-access conventions

### Query key factories

Use deterministic factories:

```ts
export const orderKeys = {
  all: (merchantId: string) => ['merchant', merchantId, 'orders'] as const,
  list: (merchantId: string, filters: OrderFilters) =>
    [...orderKeys.all(merchantId), 'list', filters] as const,
  detail: (merchantId: string, orderId: string) =>
    [...orderKeys.all(merchantId), 'detail', orderId] as const,
}
```

Never use ad-hoc string keys throughout components.

### Error normalization

Convert raw Supabase/network/database errors into typed app errors:

- `AuthRequiredError`
- `PermissionDeniedError`
- `ValidationError`
- `ConflictError`
- `OfflineError`
- `NotFoundError`
- `IntegrationError`
- `UnknownAppError`

UI should not parse database error strings.

### Pagination

Use cursor/keyset pagination for high-volume orders/messages/movements. Offset pagination is acceptable only for small admin/reference lists.

---

## 8. Database migration rules

- Every schema change is a committed migration.
- Never hand-edit production schema from dashboard without back-porting the exact migration immediately.
- Migrations are immutable once applied to shared environments.
- Destructive changes require staged migration: add/backfill/switch/drop.
- Generate Supabase TypeScript types after schema changes.
- CI fails if generated types are stale.
- Seed data is deterministic and non-sensitive.

---

## 9. Storage strategy

Buckets:

- `product-images`
- `expense-receipts`
- `merchant-assets`
- optional `conversation-media` if WhatsApp media retention is required

Use storage object paths scoped by merchant id, e.g.:

```text
{merchant_id}/products/{product_id}/{uuid}.jpg
```

Bucket/storage policies must enforce tenant ownership. Do not make internal receipts publicly readable.

For customer-facing product images, use either public bucket semantics or signed/proxied URLs according to the chosen privacy/cache model. Record this in an ADR before implementation.

---

## 11. Realtime strategy

Use Realtime selectively:

Good candidates:

- new WhatsApp order appears while merchant app is open
- order status updates across merchant devices
- inventory availability changes relevant to open screens
- sync hints/invalidation

Avoid subscribing to every high-volume table globally. Scope by merchant and relevant screen. Realtime is an acceleration path; normal query refetch/sync must still recover correct state after missed events.

---

## 10. Notifications

Push notification examples:

- New WhatsApp order
- Order requires confirmation
- Low-stock threshold crossed
- Purchase expected/overdue later
- Cash variance flagged later

Notification payload should contain a stable deep-link target such as:

```json
{
  "type": "order.new",
  "merchant_id": "...",
  "order_id": "...",
  "route": "/orders/..."
}
```

Never put sensitive customer/order details in lock-screen notification bodies unless merchant explicitly enables it.

---

## 11. Performance budgets

Mobile targets on mid/low-range Android hardware:

- app usable shell quickly from local state
- product search should not require remote round trip for cached catalog
- lists virtualized
- images resized/compressed
- avoid fetching entire order history
- dashboard uses aggregated RPC/view, not N+1 client queries

Database:

- index all foreign keys used in filters/joins
- composite indexes start with `merchant_id` for tenant-scoped high-volume queries when appropriate
- query plans reviewed for report endpoints
- no unbounded `select *` on messages/movements/orders

---

## 12. Feature flags

Use merchant-scoped feature flags for risky/incomplete features:

- customer credit
- stock transfers
- campaigns
- provider-specific payment integration
- advanced reports

Feature flags must not be used as a substitute for authorization.

---

## 13. Platform admin boundary

If an internal admin console exists, it is a separate privileged surface. It may use service-role access only on trusted server-side code. No service role key is shipped to any browser or mobile bundle.

Admin capabilities must be audited, especially:

- suspending merchant
- changing subscription/entitlements
- impersonation/support access if ever introduced
- integration credential changes
- destructive data operations


## 14. Canonical command boundary

All multi-row business mutations listed in `12_DOMAIN_COMMANDS_AND_ERRORS.md` are treated as named domain commands. Do not expose generic privileged mutations such as `set_stock`, `update_order_status`, or `mark_payment_paid`.

The client architecture should contain an explicit command service layer for these operations. Shared command input/output/error contracts belong in typed packages described by `19_API_AND_DATA_CONTRACTS.md`.

## 15. Public storefront architecture

The customer-facing storefront uses dedicated safe catalog/storefront projections and narrowly scoped order-creation/status endpoints. Anonymous access must never receive broad merchant-domain table select privileges.

Public order status is authorized by an opaque token or equivalent secure capability, not by merchant membership and not by guessable order number alone.

## 16. Fulfillment and external provider adapters

Delivery/payment/messaging providers are adapters around canonical Sugu OS entities. Provider-specific states are stored as integration metadata and mapped into domain commands/events; provider payloads do not become core order/inventory state.

## 17. Bulk job architecture

Imports, campaigns, large exports and provider retries may require durable background-style job processing within available server/runtime mechanisms. Jobs must be:

- tenant-scoped
- idempotent
- resumable/retryable
- observable
- bounded in batch size
- safe if the initiating client disconnects

No client may require a service-role key to perform bulk work.

## 18. Specification references for implementation

- scope/priority: `10_FEATURE_PRIORITY_MATRIX.md`
- authorization: `11_PERMISSIONS_MATRIX.md`
- transactions/errors: `12_DOMAIN_COMMANDS_AND_ERRORS.md`
- metrics: `13_REPORTING_METRICS.md`
- messaging: `14_NOTIFICATIONS_AND_MESSAGING.md`
- fulfillment: `15_DELIVERY_AND_FULFILLMENT.md`
- imports: `16_IMPORT_EXPORT_AND_MIGRATION.md`
- SaaS admin: `17_PLATFORM_ADMIN_AND_SUBSCRIPTIONS.md`
- DTO/repository contracts: `19_API_AND_DATA_CONTRACTS.md`
- monorepo/package/task architecture: `25_MONOREPO_ARCHITECTURE.md`


## Monetization architecture

`28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` is canonical. Sugu product gating is server-resolved from versioned plans/prices, stable entitlement codes, quantitative limits, subscription state and audited overrides.

Architecture rules:

- clients never authorize features by plan-name string or hardcoded FCFA price
- shared `@sugu/entitlements` contains portable entitlement identifiers/value/snapshot types only
- SQL/RPC/Edge/admin-server code owns authoritative resolution/enforcement
- Sugu Business clients cache a client-safe server-issued entitlement snapshot/lease for offline operation
- billing provider SDKs/secrets remain server-side adapters
- subscription billing tables/events are separate from merchant commerce orders/payments
- plan/price versions are backward-compatible historical contracts for installed clients and grandfathered merchants
- final commercial amounts/limits are configuration and may be changed without releasing new client binaries

## Orange Money payment boundary

Orange Money is the first concrete provider implementation, but not a dependency of the order aggregate.

- `@sugu/payment-core` owns provider-neutral statuses, capabilities, references and normalized errors.
- Orange API network calls, OAuth tokens and secrets are server-only under trusted Supabase/server integration code.
- Clients create payment requests through Sugu APIs/commands; they never hold Orange privileged credentials.
- Orange provider states map into stable Sugu statuses before domain commands run.
- Browser return/redirect state is UX-only, never authoritative proof of payment.
- Provider callbacks/status queries and reconciliation converge on the same idempotent command path.
- Commerce payments and Sugu subscription billing may share the Orange adapter implementation, but never the same financial tables/ledger.

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
