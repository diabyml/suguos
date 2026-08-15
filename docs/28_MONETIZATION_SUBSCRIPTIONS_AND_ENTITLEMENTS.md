# Monetization, Subscriptions and Entitlements

Status: **Canonical monetization architecture**

Product principle:

> **Build monetization capability now. Tune monetization numbers later.**

This document defines the business and technical architecture required so Sugu can charge merchants later without rewriting product authorization, deleting merchant data on downgrade, or coupling clients to one billing provider. It intentionally does **not** lock final FCFA price points.

---

## 1. What is decided now vs later

### Decided now

Sugu must have from the foundation:

- plan catalog
- immutable/versioned price records
- entitlement catalog
- plan-to-entitlement mapping
- quantitative usage limits
- merchant subscription state
- entitlement overrides
- server-side entitlement enforcement
- client-readable entitlement summaries
- subscription events/audit history
- trial/grace/suspension state model
- downgrade/data-preservation behavior
- offline entitlement snapshot/lease behavior
- billing-provider abstraction
- grandfathering support
- test fixtures and CI coverage

### Tuned later

The following are commercial configuration, not architectural constants:

- exact monthly/annual XOF prices
- final public plan names
- annual discount percentage
- trial duration
- grace-period duration
- launch promotions
- coupons/referrals
- per-message/per-transaction commercial fees
- exact staff/branch/product/message limits
- final production contract/fee details for the selected Orange Money subscription payment integration

No client or domain package may hardcode these values.

---

## 2. Monetization principles

1. **Entitlements, not plan-name conditionals.** Product access checks use stable entitlement codes such as `desktop_access`, not `plan === "pro"`.
2. **Server enforcement is authoritative.** Client UI can hide/disable features but cannot grant access.
3. **Prices are versioned.** Activated historical prices are not edited in place.
4. **Grandfathering is supported.** Existing subscriptions can remain attached to an older price version.
5. **Downgrades never delete merchant data.** Limits block additional creation or gated operations; historical data remains preserved/readable according to lifecycle policy.
6. **Merchant commerce money and Sugu subscription money are separate domains.** Never mix subscription charges with merchant customer `payments`.
7. **Provider-independent core.** Billing provider IDs/states are integration metadata; Sugu owns the canonical subscription state.
8. **Offline shops are considered.** Sugu Business uses a cached entitlement snapshot with a server-issued validity period rather than requiring live billing checks for every screen.
9. **Commercial values are configuration.** Final prices/limits can change without application releases.
10. **Every transition is auditable and idempotent.** Billing webhooks and admin changes cannot double-apply state.

---

## 3. Canonical entitlement model

Entitlements are stable machine identifiers. Initial examples:

### Core feature entitlements

- `pos_access`
- `inventory_access`
- `customer_management`
- `customer_credit`
- `purchasing_access`
- `expense_management`
- `cash_management`
- `basic_reports`
- `advanced_reports`
- `whatsapp_commerce`
- `campaigns_access`
- `desktop_access`
- `multi_branch`
- `data_export`
- `integrated_payments`
- `api_access`

### Quantitative limit entitlements

- `max_active_staff`
- `max_active_branches`
- `max_active_products`
- `max_monthly_orders`
- `max_monthly_campaign_recipients`
- `max_whatsapp_connections`

An entitlement has a value type:

- boolean
- integer limit
- enum/string only when justified

Do not encode price into entitlement definitions.

---

## 4. Required data model

### `plans`

Logical product tier independent of a particular price.

Required concepts:

- `id`
- stable `code`
- localized display-name key or configured label
- active/archived status
- sort/order metadata
- public/internal visibility
- timestamps

A plan can remain stable while its commercial price changes.

### `plan_versions`

Versioned commercial/packaging definition.

Required concepts:

- `id`
- `plan_id`
- immutable version identifier
- `effective_from`
- optional `retired_at`
- configuration/status (`draft`, `active`, `retired`)
- metadata

Once a version has active subscriptions, do not mutate its historical entitlement/price meaning in a way that rewrites merchant history. Create a new version.

### `plan_prices`

Required concepts:

- `id`
- `plan_version_id`
- ISO currency, initially `XOF` when Sugu prices are configured
- integer `amount_minor`
- billing interval (`monthly`, `annual`, etc.)
- active/sellable state
- optional provider price identifier
- effective dates

**Final price amounts are intentionally not fixed by this document.**

### `entitlement_definitions`

Required concepts:

- stable entitlement `code`
- value type
- description
- default safe behavior
- category
- active/deprecated state

### `plan_entitlements`

Maps a plan version to entitlement values.

Examples:

```text
plan_version -> desktop_access = true
plan_version -> max_active_staff = 5
plan_version -> max_active_branches = 1
```

### `merchant_subscriptions`

Required concepts:

- `merchant_id`
- `plan_version_id`
- optional `plan_price_id`
- canonical status
- start/current-period timestamps
- trial end
- grace end
- cancellation/end timestamps
- price/grandfathering reference
- billing-provider references nullable
- created/updated metadata

A merchant has at most one canonical current primary Sugu OS subscription unless a later product decision explicitly introduces add-ons.

### `merchant_entitlement_overrides`

For support/pilot/custom contracts without creating ad hoc client logic.

Required concepts:

- `merchant_id`
- entitlement code
- override value
- reason
- optional expiration
- actor/audit reference

Overrides are server-controlled and audited.

### `subscription_events`

Append-only event/history table.

Examples:

- trial started
- plan assigned
- plan upgraded
- downgrade scheduled/applied
- payment succeeded/failed
- grace started
- suspended
- resumed
- cancelled
- entitlement override added/expired
- provider webhook reconciled

Required metadata:

- merchant/subscription
- event type
- source (`admin`, `billing_provider`, `system`, `migration`)
- provider event id if applicable
- idempotency key
- safe metadata
- timestamp

### `usage_counters` / auditable usage records

When limits are enabled, counted usage must be reproducible and server-verifiable. Counters may be materialized for performance, but the counted definition is canonical in product/domain docs.

Never rely solely on client analytics events for billing-critical usage.

---

## 5. Subscription state machine

Canonical states:

```text
trialing
active
past_due
grace_period
suspended
cancelled
expired
```

Allowed transitions are implemented server-side and tested.

### MVP behavior

The state machine and server enforcement exist even before automatic billing integration.

For pilot/beta merchants, authorized platform staff may assign/transition subscriptions manually. This lets Sugu validate packaging without coupling MVP to a billing provider.

### P1 behavior

Billing-provider webhooks map idempotently into the same state machine. Provider states never become the application's direct feature-gating truth.

---

## 6. Canonical feature-gating flow

Never:

```ts
if (merchant.plan === 'pro') enableDesktop()
```

Use:

```ts
hasEntitlement('desktop_access')
```

Server-side mutation path:

```text
request
  -> authenticate user
  -> authorize merchant capability
  -> resolve subscription + plan entitlements + active overrides
  -> validate relevant usage limit
  -> execute domain command
  -> record usage/event when applicable
```

Authentication, merchant authorization and monetization authorization are separate checks.

A merchant owner does not bypass Sugu plan entitlements merely because they are merchant owner.

---

## 7. Canonical server contracts

Implement named server functions/helpers rather than scattering SQL/client checks.

At minimum the architecture must support equivalents of:

### `get_merchant_entitlement_snapshot(merchant_id)`

Returns client-safe resolved entitlement state, including:

- subscription status
- plan/version safe identifiers
- resolved boolean entitlements
- resolved numeric limits
- current usage where useful
- snapshot version
- issued timestamp
- validity/refresh timestamp for offline clients

It must not expose billing secrets/provider credentials.

### `require_merchant_entitlement(merchant_id, entitlement_code)`

Trusted server/RPC helper used by gated commands.

### `require_usage_capacity(merchant_id, entitlement_code, requested_delta)`

Rejects creation/increment when a quantitative limit would be exceeded.

### `change_merchant_subscription(...)`

Platform-authorized command for manual assignment/change before billing automation.

Must:

- validate target plan/version
- use idempotency/correlation metadata
- append subscription event
- invalidate/refresh entitlement snapshot
- never modify merchant sales/payment tables

Exact public RPC exposure may differ; privileged platform commands should normally remain behind a trusted admin/server boundary.

---

## 8. Limit semantics

Every quantitative limit requires an exact counted definition.

Canonical baseline examples:

- `max_active_staff` counts enabled merchant memberships, excluding historical/disabled memberships.
- `max_active_branches` counts active branches, not archived branches.
- `max_active_products` counts non-archived products according to catalog policy.
- `max_monthly_orders` counts qualifying created/completed orders using the canonical billing-period timezone/boundary.
- `max_monthly_campaign_recipients` counts provider-attempted qualifying recipients after deduplication according to campaign rules.

If a limit is absent/unlimited, represent it explicitly; do not use ambiguous magic numbers in clients.

---

## 9. Upgrade behavior

Upgrades may take effect immediately or at period boundary according to configured commercial policy.

Architecture requirements:

- new entitlement snapshot is generated
- newly allowed features become available without app release
- historical subscription/price version remains auditable
- billing provider proration, if any, is adapter/configuration behavior and must not alter merchant commerce orders/payments

The exact proration policy can be tuned later.

---

## 10. Downgrade behavior

**Never delete data to satisfy a lower plan.**

Example: merchant has 3 active branches and moves to a plan with `max_active_branches = 1`.

Canonical behavior:

- preserve all three branches and their history
- preserve reports/orders/inventory
- mark usage as above limit
- block creation/reactivation that increases the violating resource count
- require merchant/admin action to return within limit before additional creation
- do not silently archive/delete resources

For a boolean entitlement removed on downgrade:

- preserve historical data
- disable new gated operations according to entitlement policy
- keep owner read/export access where safe and legally/product appropriate

Example: losing `whatsapp_commerce` must not delete WhatsApp-origin order history.

---

## 11. Trial behavior

Trial is a subscription state, not a special client build.

Trial configuration may define:

- trial plan version
- trial duration
- granted entitlements
- usage limits
- whether payment method is required

These values are server configuration and can be tuned later.

At trial end, the canonical transition is configured server-side. Clients display the resulting state; they do not calculate trial expiration independently as authority.

---

## 12. Grace, suspension and expiration

Sugu must avoid data-hostage behavior.

Canonical baseline:

### Grace period

- clear owner/admin notice
- preserve data
- server-configurable write policy
- billing recovery/resolution path

### Billing suspension/expiration

- preserve merchant data
- preserve owner access to account/subscription information
- preserve read/export access where feasible
- block new monetization-gated writes/commerce according to resolved entitlement policy
- do not delete catalog/orders/customers/inventory because payment failed

Security/abuse suspension is a separate platform state/reason and may be more restrictive.

Exact grace duration is configurable and not hardcoded in apps.

---

## 13. Grandfathered pricing

A merchant subscription references a specific plan/price version.

When Sugu changes a public price:

- create/activate a new plan price/version
- new subscriptions can use the new version
- existing subscriptions remain on their referenced price by default
- migrating existing subscriptions is an explicit audited commercial action

Never update one mutable `plans.price` field and accidentally rewrite the commercial meaning of all existing subscribers.

---

## 14. Offline entitlement behavior

Sugu Business Mobile/Desktop must not require a live billing request for every gated screen or POS operation.

The server issues a client-safe entitlement snapshot/lease with:

- resolved entitlement values
- subscription status
- snapshot/version identifier
- issued timestamp
- refresh/valid-until timestamp

The exact lease duration is server-configured and may differ by plan/state. **Do not hardcode the number of days in clients.**

Offline rules:

1. while the cached snapshot is valid, back-office clients may perform offline operations allowed by that snapshot;
2. the durable outbox preserves the entitlement snapshot/version context used when the offline operation was accepted locally;
3. on reconnect, canonical server commands still enforce current server state and defined offline reconciliation policy;
4. after the entitlement lease expires with no ability to refresh, the client enters `subscription_verification_required` for gated new writes while preserving safe local read/export access;
5. subscription failure must never corrupt/delete the local cache or historical records.

For critical pilot deployments, lease duration can be configured generously without changing client code.

---

## 15. Billing-provider abstraction

P1 integrates a provider through a server-side adapter.

The core interface needs concepts such as:

```text
createCustomer
startCheckoutOrSubscription
changeSubscription
cancelSubscription
fetchSubscription
verifyWebhook
reconcilePaymentEvent
```

Do not import provider SDKs into shared pure domain packages or client apps.

Provider identifiers live in platform/billing integration tables.

Webhook requirements:

- signature verification
- durable raw/safe event record according to retention policy
- provider event id uniqueness
- idempotent processing
- retry/reconciliation path
- no direct trust of client-reported payment success

---

## 16. Pilot/development plan strategy

During MVP development, use explicit non-public test/pilot configurations instead of fake hardcoded production prices.

Recommended concepts:

- `dev_full_access` — local/test only; all relevant entitlements, never offered publicly
- `pilot` — manually assigned production-beta packaging with configurable entitlements/limits and zero or separately agreed price until commercial pricing is finalized

These are configuration records, not `if development` feature bypasses.

RLS/authorization and entitlement code paths still execute in development tests.

---

## 17. Client UX requirements

All three client surfaces consume the same resolved entitlement truth.

### Sugu Business Mobile/Desktop

Must support:

- subscription status/settings view for authorized merchant users
- plan/feature limit notices
- above-limit state
- trial/grace/suspension notices
- refresh/retry state
- offline entitlement lease state
- upgrade/contact-sales CTA when configured

### Sugu Commerce

If a merchant loses storefront/WhatsApp entitlement:

- behavior is server-controlled
- historical merchant orders remain preserved
- public storefront may become unavailable/limited according to policy
- do not expose internal billing detail to customers

### Platform admin

Authorized platform staff can:

- inspect resolved entitlements
- assign/change pilot/manual plan
- add expiring overrides with reason
- inspect subscription events
- inspect provider reconciliation state when billing is integrated

All sensitive changes are audited.

---

## 18. Monorepo ownership

Add a runtime-portable package:

```text
packages/entitlements/
```

Suggested package name:

```text
@sugu/entitlements
```

It may contain:

- stable entitlement identifiers
- entitlement value types
- client-safe snapshot types
- pure helpers for interpreting resolved snapshots
- UI-agnostic limit-display helpers where appropriate

It must **not** contain:

- billing provider SDKs
- service-role credentials
- direct privileged subscription mutations
- Electron/Expo/DOM code
- server authorization bypasses

Server enforcement remains in SQL/RPC/Edge/admin-server code backed by canonical database state.

`@sugu/contracts` contains command/event/error contracts where monetization crosses API boundaries.

---

## 19. Canonical errors

Add/maintain stable machine codes such as:

- `ENTITLEMENT_REQUIRED`
- `PLAN_LIMIT_REACHED`
- `SUBSCRIPTION_PAST_DUE`
- `SUBSCRIPTION_SUSPENDED`
- `SUBSCRIPTION_EXPIRED`
- `SUBSCRIPTION_VERIFICATION_REQUIRED`
- `INVALID_PLAN_VERSION`
- `SUBSCRIPTION_STATE_CONFLICT`
- `BILLING_EVENT_ALREADY_PROCESSED`

Clients localize these through `@sugu/i18n`; business logic never branches on translated messages.

---

## 20. Security and RLS

- merchants can read only their own client-safe subscription/entitlement view
- merchant users cannot edit plan/price/entitlement definitions
- merchant owners cannot grant themselves overrides
- platform mutation APIs require explicit platform capability
- billing provider secrets remain server-side
- service-role use never substitutes for authorization checks
- subscription/override changes produce immutable audit/subscription events
- public Sugu Commerce endpoints receive only the minimum gating result needed

---

## 21. Testing requirements

### Unit

- entitlement resolution precedence
- boolean/numeric entitlement interpretation
- limit math
- downgrade over-limit behavior
- snapshot expiration interpretation
- price-version/grandfathering rules

### Database/integration

- merchant A cannot read merchant B subscription data
- merchant cannot mutate plan/entitlement definitions
- entitlement-gated command rejects unauthorized plan
- override expiration restores base entitlement
- usage limit rejects exactly at configured boundary
- downgrade preserves data
- repeated subscription-change idempotency behaves correctly
- subscription events are append-only/auditable

### Billing adapter P1

- invalid webhook signature rejected
- duplicate provider event does not duplicate transition
- out-of-order event is reconciled safely
- provider failure does not corrupt canonical subscription

### Offline

- valid cached entitlement permits documented offline flow
- expired lease blocks gated new writes with canonical error/state
- reconnect refreshes snapshot
- queued operation uses documented server reconciliation path

---

## 22. Milestone integration

### Milestone 0 — monetization foundation

Must establish:

- `@sugu/entitlements` package
- stable entitlement codes/value types
- client-safe entitlement snapshot contract
- canonical subscription/error/event contracts
- schema/migrations for plan catalog, versions, prices and entitlement definitions/mappings as dependency order permits
- seed/test `dev_full_access` configuration
- no hardcoded production price constants in clients
- monetization tests for pure resolution/contracts

### Milestone 1 — merchant subscription binding

When `merchants` exists, add:

- `merchant_subscriptions`
- `merchant_entitlement_overrides`
- subscription events
- merchant-safe resolved entitlement view/function
- server authorization/gating helpers
- manual platform assignment path for pilot merchants
- RLS tests

### Subsequent MVP milestones

Every gated command declares its entitlement/limit requirement. Pilot merchants can receive broad entitlements while pricing is tuned.

### P1

- external billing-provider adapter
- automated billing transitions
- invoices/payment reconciliation if needed
- configured public self-serve checkout/upgrade flows

---

## 23. Definition of done for a monetized feature

A feature that may be plan-gated is not done unless:

- stable entitlement code exists
- base plan mapping can express availability
- server command enforces entitlement where applicable
- client handles unavailable/limit/grace/suspended states
- localization keys exist
- tests cover allowed and denied cases
- offline policy is defined if back-office/offline capable
- telemetry/audit does not leak billing secrets
- no plan name or FCFA amount is hardcoded into feature logic

---

## 24. Explicit non-goals for now

This architecture does not require immediately implementing:

- final Sugu public price points
- automatic recurring debit or final Orange Money production contract details (Orange Money is selected; commercial/API activation is handled by `29_ORANGE_MONEY_API_INTEGRATION.md`)
- invoices compliant with every future jurisdiction
- usage-based metered billing
- coupons/referrals
- reseller billing
- marketplace revenue share
- full accounting recognition/deferred revenue

Those can be added without replacing the entitlement/subscription core.

---

## 25. Acceptance criteria

Monetization capability is architecturally ready when:

- apps gate features by entitlement, never by plan-name string
- price values are data/configuration, not application constants
- price/version model supports grandfathering
- downgrade preserves data and blocks only disallowed new operations
- server, not client, authoritatively enforces entitlements/limits
- merchant cannot self-upgrade by manipulating requests
- manual pilot plan assignment works before billing provider integration
- all clients read one canonical entitlement snapshot contract
- mobile/desktop have defined offline entitlement lease behavior
- subscription money is isolated from merchant customer payment money
- tests prove tenant isolation, enforcement, idempotency and preservation behavior

## Orange Money billing decision

For Mali, Sugu intends to collect merchant subscription invoice/renewal payments through **Orange Money API**. The monetization core remains provider-neutral, but Orange Money is no longer an undecided provider.

- price/version/entitlement logic does not depend on Orange
- Orange payment attempts live in billing-provider integration records, separate from merchant order payments
- verified Orange success activates/extends billing state idempotently
- merchant-initiated periodic renewal is the baseline
- automatic recurring debit is not assumed unless Orange explicitly supports/contracts it
- final Orange commercial fees do not become product-code constants; they are configuration/finance inputs

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
