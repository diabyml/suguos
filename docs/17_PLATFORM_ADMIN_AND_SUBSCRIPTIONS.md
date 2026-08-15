# Platform Administration, Plans and Subscriptions

Status: Canonical SaaS/platform administration boundary

## 1. Purpose

Sugu OS is multi-tenant SaaS. Platform administration must be separated from merchant administration and must not become an unsafe universal bypass embedded in ordinary client code.

## 2. Platform roles

Suggested internal platform roles:

- `platform_support`
- `platform_ops`
- `platform_admin`

These are not merchant membership roles.

Platform identities and permissions should use a separate trusted/admin surface and server authorization layer.

## 3. Plans and entitlements

Detailed monetization data model, versioned pricing, entitlement/limit resolution, downgrade/grandfathering and offline lease behavior are canonical in `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`. This document owns the platform-admin/security boundary.

Canonical plan examples are product-configured, not hardcoded in clients.

Entitlements may include:

- number of active staff
- number of branches
- WhatsApp connection
- campaign access
- report/export access
- advanced inventory
- integrated payments
- API/integration features

Client UI may hide/disable unavailable features, but the server enforces entitlements.

## 4. Subscription lifecycle

Recommended states:

- `trialing`
- `active`
- `past_due`
- `grace_period`
- `suspended`
- `cancelled`
- `expired`

MVP uses the real subscription/entitlement state model and may use manual/admin plan assignment while commercial billing is not integrated. Final public FCFA prices remain configurable. Do not create a client-side unlimited bypass for pilots.

P1 billing integration maps provider subscription/payment events into this lifecycle idempotently.

## 5. Grace and suspension behavior

Product policy must avoid data hostage behavior.

Recommended:

- grace period: normal or limited writes with clear notices depending on plan policy
- suspended: read/export access for owner where feasible; block new commerce writes that exceed policy
- never delete merchant data merely because subscription expired
- external storefront behavior on suspension is explicit: unavailable or limited according to plan policy

Any destructive retention policy requires separate legal/product approval and documented notice process.

## 6. Usage limits

If plan limits exist, enforce server-side and define exact counted entity:

- active staff, not historical memberships
- active branches
- messages/campaign recipients by billing period if applicable
- integration connections

Usage counters used for billing must be auditable and not depend solely on client analytics events.

## 7. Platform admin capabilities

P1 support console may provide:

- merchant search by safe identifiers
- subscription/entitlement view
- integration health
- webhook/job diagnostics
- feature flags
- environment/build status
- support notes/tickets references
- audited limited remediation actions

## 8. Impersonation policy

Default: **no unrestricted silent impersonation**.

If support-assisted impersonation is ever added:

- explicit elevated capability
- reason/ticket required
- strong re-authentication
- time-limited session
- visible banner
- immutable audit record
- prohibit owner-security/billing changes unless separately approved

Prefer diagnostic read tools over impersonation.

## 9. Merchant suspension/security lock

Platform may need to suspend a merchant for security/abuse. This is different from billing suspension and should have separate reason/state/audit fields.

Emergency lock must be reversible by authorized platform staff and should prevent sensitive writes/integrations while preserving forensic/audit data.

## 10. Feature flags

Flags may target:

- environment
- plan
- merchant allowlist
- percentage/cohort if a real flag service exists

Feature flags never replace migrations/backward-compatible schema strategy.

## 11. Billing integration — P1

Use a provider adapter with:

- checkout/initiation server-side
- provider customer/subscription IDs
- verified webhooks
- idempotent event storage
- invoice/payment status if needed
- reconciliation diagnostics

Do not tie merchant `orders/payments` to platform subscription billing tables. They are different money domains.

## 12. Audit

Platform-sensitive actions require audit records including:

- actor
- target merchant
- action
- reason
- before/after safe metadata
- correlation/request id
- timestamp

Service automated actions identify service actor/job source.

## 13. Acceptance criteria

- merchant user cannot access platform admin APIs
- platform support cannot silently gain merchant owner capability
- entitlement is enforced server-side
- webhook replay does not duplicate subscription transitions
- suspended/expired behavior matches documented policy
- platform actions appear in admin audit history

## Orange Money subscription payment provider

For Mali, Orange Money is the default intended provider for merchants paying Sugu subscription invoices/renewals. This does not change entitlement/price-version semantics.

- create a Sugu billing invoice/renewal amount from versioned pricing
- initiate Orange Money through trusted server integration
- activate/extend paid-through state only after verified provider success
- do not place this money in merchant customer `payments`
- do not assume automatic recurring debit unless the active Orange contract/API explicitly supports it
- preserve manual/admin settlement path for support and external onboarding contingencies

See `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` and `29_ORANGE_MONEY_API_INTEGRATION.md`.
