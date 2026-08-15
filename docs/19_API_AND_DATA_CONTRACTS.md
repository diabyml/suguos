# API, Repository and Shared Data Contracts

Status: Canonical client/backend contract rules

## 1. Principle

Clients consume typed repositories/queries and domain commands. UI components should not assemble ad hoc Supabase queries throughout the codebase.

Generated Supabase database types are the persistence contract; shared domain DTOs are narrower application contracts.

## 2. Shared package responsibilities

`packages/domain`:

- enums/state machines
- money/quantity helpers
- canonical error code union
- pure permission helpers for UI hints only
- DTO types that do not expose secret/admin columns

`packages/validation`:

- input schemas shared where runtime-compatible
- phone/money/quantity validation
- order/cart/import schemas

`packages/supabase-types`:

- generated database schema types only

## 3. ID rules

- UUID/ULID-style opaque identifiers for internal entities according to chosen migration convention.
- Human order number is unique within merchant scope and is not the authorization token.
- Public order/status access uses separate opaque token/key.
- External provider IDs are stored in explicit provider reference columns/tables and never become primary keys.

## 4. Money DTO

Recommended transport representation:

```ts
type Money = {
  amount: string; // integer minor-unit string to avoid JS precision problems for bigint
  currency: 'XOF' | string;
};
```

If implementation safely constrains values within JS safe integer range, a documented number representation may be used at UI boundary, but persistence remains integer and no floating-point arithmetic is allowed for totals.

## 5. Quantity DTO

Decimal quantity should use a decimal string in transport/domain boundaries where precision matters:

```ts
type Quantity = string; // e.g. "2", "1.500"
```

Products marked integer-only reject fractional quantities server-side.

## 6. Pagination

List endpoints/repositories use deterministic cursor or bounded page pagination. Never load all historical orders/messages into mobile memory.

Every ordered cursor query must include a stable tie-breaker such as `(created_at, id)`.

## 7. Common entity DTOs

### Product list projection

Contains only fields needed for list/public catalog:

- product/variant ids
- name
- variant label
- primary image
- sell price
- publish/active status
- unit
- availability summary when requested

Do not expose cost price in anonymous/public projections.

### Order summary

- id/public number
- channel
- status
- payment status
- fulfillment type/status
- customer summary
- total
- created/confirmed/fulfilled timestamps
- action-needed flag derived server/repository-side

### Order detail

- immutable item snapshots
- totals/adjustments
- payments/refunds summary
- fulfillment snapshot
- timeline/status history
- permitted internal notes for authenticated merchant user

## 8. Public catalog boundary

Anonymous queries should use a dedicated safe view/function/projection containing only publishable fields.

Do not grant anonymous select on broad product tables containing:

- cost
- internal notes
- unpublished items
- merchant configuration secrets
- staff/audit data

## 9. Repository interface examples

```ts
interface CatalogRepository {
  listProducts(input: ListProductsInput): Promise<Page<ProductSummary>>;
  getProduct(id: string): Promise<ProductDetail>;
  upsertProduct(input: ProductInput): Promise<ProductDetail>;
}

interface OrderRepository {
  listOrders(input: ListOrdersInput): Promise<Page<OrderSummary>>;
  getOrder(id: string): Promise<OrderDetail>;
}
```

Transactional methods such as `confirmOrder` belong in a command service/client, not generic `updateOrder`.

## 10. No generic privileged mutation API

Avoid APIs such as:

- `updateOrderStatus(status)`
- `setStock(quantity)`
- `setPaymentStatus(paid)`

Use named commands in `12_DOMAIN_COMMANDS_AND_ERRORS.md`.

## 11. Version/concurrency

Entities subject to concurrent edits may carry `version` or use `updated_at`/expected version semantics. Catalog edits should detect lost updates rather than silently overwriting when two staff edit the same product.

Stock/order/payment correctness relies on transactional commands and row locking/invariant checks, not client-side optimistic version alone.

## 12. Dates/time

API timestamps are ISO-8601 UTC strings. Date-only business fields (e.g. due date) use explicit `YYYY-MM-DD` merchant-local semantics and are not converted into midnight UTC timestamps accidentally.

## 13. Error contract

All command/repository layers normalize backend failures to the `DomainError` shape in `12_DOMAIN_COMMANDS_AND_ERRORS.md`.

UI maps `messageKey` to localized copy and may show correlation ID for support.

## 14. Webhook contracts

Inbound provider webhook handlers:

- verify signature/auth before trusting payload
- persist provider event ID/hash for dedupe
- normalize to internal event/command
- return provider-appropriate acknowledgement
- never let raw provider field names leak as core domain state

Outbound webhooks/API are Future unless separately specified.

## 15. Storage contracts

Client obtains permitted upload route/signed policy according to Supabase Storage/RLS design. Database row referencing an uploaded file is created only after successful upload flow and authorization.

Orphan cleanup job may remove abandoned uploads after retention window.

## 16. Contract testing

Required:

- generated DB types compile
- public projections contain no cost/private columns
- DTO validation tests
- command error normalization tests
- backward-compatible migration test for active clients where applicable
---

## Monorepo contract ownership

Portable API/domain command DTOs and canonical errors live in `packages/contracts`; generated database types live only in `packages/supabase-types`; injected-client query/RPC helpers live in `packages/data-access`; deterministic TanStack Query keys live in `packages/query-keys`. Applications own runtime/session adapters. Do not duplicate generated Supabase types or command DTOs per client. See `25_MONOREPO_ARCHITECTURE.md`.



---

## Localization contract

API/RPC/domain contracts return stable machine-readable codes/structured values. Clients localize at presentation boundaries using `@sugu/i18n` and `26_BRAND_AND_LOCALIZATION.md`. Do not send localized strings as the only representation of an error/status that client logic must interpret. Locale may be an explicit request/rendering preference for customer documents/messages, but it never replaces canonical IDs, integer money or timestamps.


## Monetization and entitlement contracts

Canonical semantics are in `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`. Shared API/contracts must expose stable machine concepts rather than plan-name/price conditionals.

Required client-safe contract concepts:

- `EntitlementCode`
- boolean/numeric entitlement values
- `MerchantEntitlementSnapshot` with subscription status, resolved values/limits, snapshot version, issued/valid-until timestamps
- canonical monetization errors (`ENTITLEMENT_REQUIRED`, `PLAN_LIMIT_REACHED`, `SUBSCRIPTION_SUSPENDED`, etc.)
- subscription event identifiers/types for trusted platform workflows

Privileged plan/subscription mutation contracts are platform/server-only. Provider SDK payload types must not leak into general client/domain contracts. Final FCFA amounts are data returned from server/configuration when needed, never exported TypeScript constants.

## Orange Money integration contracts

Client-safe contracts expose only Sugu-normalized payment data:

- provider code (`orange_money`)
- attempt id
- normalized status
- customer action/navigation data that is explicitly safe to expose
- expiry when known
- safe retryability
- canonical error code

Never expose Orange Client Secret, authorization header, bearer token, merchant secret material, raw sensitive provider payload or customer OTP.

Provider callback/status routes are trusted-server endpoints and feed `record_provider_payment_result`/subscription equivalent. Exact Orange request/response schemas must be generated/validated against the current official Orange reference at implementation time rather than frozen from unofficial examples.
