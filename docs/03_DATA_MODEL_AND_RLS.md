# Data Model and Row Level Security

## 1. Global conventions

Every merchant-owned business table should include:

```text
id uuid primary key default gen_random_uuid()
merchant_id uuid not null references merchants(id)
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

Where relevant also include:

- `branch_id`
- `created_by`
- `updated_by`
- `archived_at`
- `version bigint` or `updated_at` conflict marker

Rules:

- `merchant_id` is never nullable on tenant-owned rows.
- Do not infer merchant ownership only through deep joins when a direct tenant key makes RLS simpler and safer.
- Use UUIDs generated client-side for offline-created aggregates when appropriate.
- Foreign-key relationships must not allow rows across merchants; enforce with checks/triggers or composite relationships where needed.

---

## 2. Identity and tenancy

### `profiles`

- `id uuid PK references auth.users(id)`
- `display_name text`
- `phone text`
- `preferred_locale text` nullable; canonical launch values follow `26_BRAND_AND_LOCALIZATION.md`
- `avatar_path text`

### `merchants`

- `id`
- `name`
- `slug`
- `default_currency text default 'XOF'`
- `timezone text default 'Africa/Bamako'`
- `default_locale text not null default 'fr-ML'`
- `status: active | suspended | closed`
- `settings jsonb` only for low-risk extensible settings; core queryable business rules should be columns

Locale identifiers are presentation preferences, not authorization or financial semantics. Validate ordinary writes against the supported-locale registry from `26_BRAND_AND_LOCALIZATION.md`; adding a new supported locale is an application/configuration change, not a reason to duplicate business rows. Audit/action codes remain language-neutral.

### `merchant_memberships`

- `merchant_id`
- `user_id`
- `role`
- `status: invited | active | disabled`
- `capability_overrides jsonb` P2/custom-role extension; not required for MVP default role bundles
- unique `(merchant_id, user_id)`

### `branches`

- `merchant_id`
- `name`
- `code`
- address fields
- `is_default`
- `active`

### `devices`

- user/merchant association
- device installation id
- platform
- last_seen_at
- revoked_at

### `notification_tokens`

- `user_id`
- `merchant_id`
- `device_id`
- provider/token
- unique active token

---

## 3. Catalog

### `categories`

- `name`
- `slug`
- `sort_order`
- `archived_at`

### `products`

- `category_id`
- `name`
- `description`
- `sku` optional product-level
- `barcode` optional
- `default_price bigint`
- `default_cost bigint` nullable
- `track_inventory boolean default true`
- `whatsapp_visible boolean default false`
- `active boolean default true`
- `low_stock_threshold numeric(14,3)` nullable
- `metadata jsonb`

### `product_variants`

- `product_id`
- `name` or structured option summary
- `sku`
- `barcode`
- `price bigint` nullable = inherit product default
- `cost bigint` nullable
- `active`
- `attributes jsonb` e.g. `{ "size": "M", "color": "Blue" }`
- unique SKU within merchant when SKU not null

### `product_images`

- `product_id`
- optional `variant_id`
- storage path
- sort order
- alt text

Historical order items store snapshots; do not depend on product row continuing to exist or keeping the same values.

---

## 4. Inventory

### `inventory_levels`

One row per `(merchant_id, branch_id, variant_id)`.

- `on_hand numeric(14,3)`
- `reserved numeric(14,3)`
- `updated_at`
- unique `(branch_id, variant_id)` within merchant

`available = on_hand - reserved` should be computed in a view/query; do not let clients directly author `reserved`.

### `stock_movements`

Append-only ledger:

- `branch_id`
- `variant_id`
- `quantity_delta numeric(14,3)`
- `movement_type`
- `reason_code`
- `reference_type`
- `reference_id`
- `unit_cost bigint` nullable
- `note`
- `created_by`
- `idempotency_key`

Movement types baseline:

- `opening_balance`
- `sale`
- `sale_return`
- `purchase_receipt`
- `adjustment_in`
- `adjustment_out`
- `transfer_out`
- `transfer_in`
- `reservation_release` is not an on-hand movement and should generally not be stored here

### `inventory_reservations`

- `branch_id`
- `variant_id`
- `order_id`
- `order_item_id`
- `quantity`
- `status: active | consumed | released | expired`
- `expires_at` nullable
- unique logical reservation per order item

The server command updates `inventory_levels.reserved` transactionally with reservation changes.

### `stock_counts`

- `branch_id`
- `status: draft | counting | submitted | applied | cancelled`
- `started_by`
- `submitted_by`
- timestamps

### `stock_count_items`

- `stock_count_id`
- `variant_id`
- `expected_quantity`
- `counted_quantity`
- `difference`

Applying count generates adjustment movements; it never overwrites ledger history.

### `stock_transfers`

- `from_branch_id`
- `to_branch_id`
- `status: draft | sent | received | cancelled`
- created/sent/received metadata

### `stock_transfer_items`

- transfer id
- variant id
- requested qty
- sent qty
- received qty

---

## 5. Customers

### `customers`

- `preferred_locale text` nullable — P1 customer-language preference; see `26_BRAND_AND_LOCALIZATION.md`

- `name`
- `phone_e164`
- `whatsapp_user_id` nullable
- `email` nullable
- `notes`
- `marketing_opt_in boolean`
- `marketing_opt_in_at`
- `last_order_at`
- `archived_at`

Indexes:

- `(merchant_id, phone_e164)`
- `(merchant_id, whatsapp_user_id)` where not null

Do not enforce globally unique phone because the same customer can shop with multiple merchants.

### `customer_ledger_entries`

- `customer_id`
- optional `order_id`
- `entry_type: charge | payment | adjustment | refund`
- `amount bigint` signed: positive increases merchant receivable/customer amount owed; negative decreases it
- `note`
- `created_by`

Prefer deriving ordinary order receivables from orders/payments; use manual adjustments sparingly.

---

## 6. Orders and sales

### `orders`

- `branch_id`
- `customer_id` nullable
- `channel: pos | manual | whatsapp | web`
- `external_reference` nullable
- `human_number text`
- `status`
- `currency text`
- `subtotal bigint`
- `discount_total bigint`
- `tax_total bigint`
- `total bigint`
- `paid_total bigint`
- `refunded_total bigint`
- `payment_status` derived/synchronized by server
- `customer_note`
- `internal_note`
- `confirmed_at`
- `fulfilled_at`
- `cancelled_at`
- `created_by`
- `idempotency_key`

Indexes:

- `(merchant_id, created_at desc)`
- `(merchant_id, status, created_at desc)`
- `(merchant_id, channel, created_at desc)`
- unique `(merchant_id, idempotency_key)` when not null
- unique external reference per integration scope where applicable

### `order_items`

- `order_id`
- `product_id` nullable-safe for history
- `variant_id` nullable-safe for history
- `product_name_snapshot`
- `variant_name_snapshot`
- `sku_snapshot`
- `quantity numeric(14,3)`
- `unit_price bigint`
- `unit_cost_snapshot bigint` nullable
- `discount_total bigint`
- `tax_total bigint`
- `line_total bigint`
- no item-level fulfillment status in MVP; order fulfillment is modeled by `order_fulfillments`. Item/shipment fulfillment is Future and requires a child-shipment model.

### `order_status_history`

- `order_id`
- `from_status`
- `to_status`
- actor
- reason/note
- timestamp

Append-only.

---

## 7. Payments and refunds

### `payments`

- `order_id`
- `customer_id` nullable
- `amount bigint positive`
- `method: cash | mobile_money | bank_transfer | card | other`
- `provider text` nullable
- `provider_reference text` nullable
- `status: pending | succeeded | failed | voided`
- `received_at`
- `created_by`
- `idempotency_key`

Never store provider credentials in this table.

### `refunds`

- `order_id`
- optional `payment_id`
- `amount bigint positive`
- `reason`
- `status: pending | succeeded | failed`
- `provider_reference`
- `created_by`
- `idempotency_key`

A refund does not delete or negate the original payment row.

---

## 8. Suppliers and purchases

### `suppliers`

- name
- phone
- email
- address
- notes
- active

### `purchase_orders`

- `branch_id`
- `supplier_id`
- human number
- status
- currency
- subtotal/discount/tax/total
- expected_at
- ordered_at
- received_at
- notes

### `purchase_order_items`

- PO id
- variant id
- quantity ordered
- quantity received
- unit cost
- line total

Receiving is performed through a transaction that updates PO quantities/status and creates stock movements.

---

## 9. Expenses and cash

### `expense_categories`

- name
- active

### `expenses`

- branch id
- category id
- amount
- occurred_at
- payment_method
- payee
- note
- receipt_path
- created_by
- voided_at / voided_by rather than destructive deletion for finalized expenses

### `cash_sessions`

- branch id
- opened_by
- opening_amount
- opened_at
- status: open | closed
- expected_closing_amount
- actual_closing_amount
- variance_amount
- closed_by
- closed_at

MVP ownership is merchant + branch + opening staff user, as finalized in section 27. Shared physical register/till sessions are a later extension.

### `cash_movements`

- cash session id
- `movement_type: sale | refund | expense | cash_in | cash_out`
- amount
- reference type/id
- reason
- created_by

---

## 10. WhatsApp/front-office domain

### `whatsapp_accounts`

- merchant id
- provider account identifiers
- display phone metadata
- status
- token/secret references must not be plain client-readable columns; use secure server environment or vault strategy

### `whatsapp_conversations`

- merchant id
- customer id
- external conversation/customer identifiers
- last_message_at
- state metadata

### `whatsapp_messages`

- conversation id
- external message id
- direction: inbound/outbound
- type
- body text nullable
- media metadata/path nullable
- delivery status
- sent/received timestamps
- raw provider payload only if retention policy permits; scrub secrets/PII not needed

### `commerce_carts`

- customer id
- branch id
- status: active | converted | abandoned | expired
- external session id
- expires_at

### `commerce_cart_items`

- cart id
- variant id
- quantity
- price snapshot or current pricing reference according to checkout policy

### `message_templates`

- merchant id
- provider template id/name
- locale
- category
- status
- parameter schema

---

## 11. Integration, events and audit

### `webhook_events`

- provider
- external_event_id
- event_type
- payload hash
- payload jsonb with retention controls
- received_at
- processed_at
- status
- error summary
- unique `(provider, external_event_id)` when provider guarantees stable id

### `domain_events`

- merchant id
- aggregate_type
- aggregate_id
- event_type
- payload jsonb
- actor_user_id nullable
- occurred_at
- sequence/version optional

Examples:

- `order.created`
- `order.confirmed`
- `order.fulfilled`
- `order.cancelled`
- `payment.recorded`
- `stock.changed`
- `product.updated`

### `integration_jobs`

- merchant id
- job type
- payload
- status: queued | processing | succeeded | failed | dead
- attempts
- next_attempt_at
- last_error
- idempotency key

### `audit_logs`

- merchant id
- actor user id nullable
- action
- entity type/id
- before jsonb nullable
- after jsonb nullable
- metadata
- created_at

Sensitive actions requiring audit at minimum:

- role changes
- stock adjustments
- payment/refund changes
- cash session close
- expense void
- order cancellation after confirmation
- integration credential/config changes

### `idempotency_keys`

Optional generic command store:

- merchant id
- scope
- key
- request hash
- response jsonb
- created_at
- expires_at
- unique `(merchant_id, scope, key)`

---

## 12. Platform subscription / monetization domain

`28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` is authoritative for monetization semantics. The database must support changing commercial prices and packaging without changing feature-gating code or rewriting historical subscriptions.

### `plans`

- stable internal plan code
- display-name/localization metadata
- active/archived/public state
- sort/config metadata

### `plan_versions`

- plan id
- immutable version identifier
- `draft | active | retired` status
- effective/retired timestamps

### `plan_prices`

- plan version id
- ISO currency
- integer amount minor
- billing interval
- active/sellable state
- optional provider price identifier
- effective dates

Final price amounts are configuration and are not hardcoded in application logic. Activated historical prices are not edited in place; create a new version/price so grandfathering remains possible.

### `entitlement_definitions`

- stable entitlement code
- boolean/integer value type
- description/category
- active/deprecated state

### `plan_entitlements`

- plan version id
- entitlement code
- configured value

### `merchant_subscriptions`

- merchant id
- plan version id
- optional plan price id
- canonical status
- start/current-period timestamps
- trial/grace/cancellation/end timestamps
- external billing identifiers nullable

### `merchant_entitlement_overrides`

- merchant id
- entitlement code/value
- reason
- expiry nullable
- platform actor/audit reference

### `subscription_events`

Append-only lifecycle/provider/admin history with source, event type, idempotency/provider event id, safe metadata and timestamp.

### `usage_counters` / usage materializations

When plan limits are enabled, usage must be server-verifiable and auditable. Counters may optimize checks but are not client-authored billing truth.

Entitlements gate Sugu product capability, never tenant security. Merchant authorization and Sugu monetization authorization remain separate checks.

---

## 13. RLS architecture

Enable RLS on every exposed table.

Define helper functions, conceptually:

```sql
is_merchant_member(target_merchant_id uuid)
has_merchant_role(target_merchant_id uuid, allowed_roles text[])
has_capability(target_merchant_id uuid, capability text)
```

Policy pattern:

### Reads

Authenticated merchant members can read rows for merchants where membership is active, subject to role-specific sensitive-field/table limits.

### Writes

- Product/catalog: owner, manager, stock manager where permitted.
- Stock movements: never arbitrary insert from ordinary clients; use RPC/domain commands.
- Orders: permitted commands by role; arbitrary status update blocked.
- Payments/refunds: permissioned commands only.
- Expenses: role-specific create; void by manager/owner/accountant as configured.
- Staff: owner/manager, with protections against manager elevating themselves to owner.

### Anonymous/public access

Do not grant anonymous users direct read access to internal `products`, `inventory_levels`, `customers` or `orders` merely to power storefronts.

Create a carefully limited public catalog projection/view/RPC returning only:

- merchant public identity
- published product/variant fields
- current public price
- image URLs/paths appropriate for public use
- coarse availability (`in_stock`, optionally quantity only if merchant explicitly allows)

Customer PII remains inaccessible anonymously.

---

## 14. RLS test matrix

Automated tests must prove:

1. Merchant A cannot select Merchant B rows.
2. Merchant A cannot insert a row with Merchant B `merchant_id`.
3. Merchant A cannot update Merchant B rows through guessed UUID.
4. Disabled membership loses access.
5. Cashier cannot manage staff.
6. Stock manager cannot refund payment by default.
7. Anon can only read approved catalog projection.
8. Webhook/service operations do not accidentally bypass tenant checks when mapping external account to merchant.
9. Storage policies mirror database tenant rules.
10. Privileged SQL functions validate caller membership/capability internally, even when `security definer` is used.

---

## 15. Data integrity invariants

Must be database-enforced where practical:

- money totals cannot be negative except explicitly signed ledger fields
- payment/refund amounts > 0
- order items quantity > 0
- reserved >= 0
- unique tenant idempotency keys
- branch belongs to same merchant as order/inventory row
- variant belongs to same merchant as inventory row
- `fulfilled_at` only when fulfilled
- no active reservation for cancelled/fulfilled orders after command completes
- inventory level updates and stock movement insert occur in same transaction
- no double-consumption of reservation
- order total calculation verified server-side


## 16. V2 canonical domain additions

The following additions are required by the complete Sugu OS specification. They supplement earlier table descriptions in this file. If an earlier field list omits one of these required fields, this section wins.

### Merchant/storefront settings

Extend merchant/branch configuration or create normalized settings tables for:

- public storefront slug/identifier
- logo/cover assets
- description
- storefront active/temporarily closed state
- opening hours
- default online fulfillment branch
- allowed fulfillment types
- flat/default delivery fee when used
- receipt/business display settings
- negative-stock and customer-credit policies

Public projections expose only safe storefront fields.

### Units of measure

`product_variants` requires:

- `unit_code` text/enum, default `piece`
- `allow_fractional_quantity boolean` default false

Supported baseline codes are defined in `01_PRODUCT_REQUIREMENTS.md`. Validate quantity scale consistently across sales, purchases, counts and transfers.

### Customer address and credit extensions

`customers` may add:

- `credit_limit bigint` nullable, P1
- `default_due_days integer` nullable, P1

Create `customer_addresses` where reusable addresses are needed:

- `merchant_id`
- `customer_id`
- label
- recipient name/phone
- address text
- landmark
- locality/city text
- optional geospatial fields only when product actually supports them
- `is_default`
- timestamps/archive

An order always stores a delivery snapshot; it never depends on the customer address remaining unchanged.

## 17. Fulfillment domain

Prefer a normalized `order_fulfillments` table if fulfillment complexity exceeds a few stable order fields. MVP still has exactly one fulfillment row per order.

### `order_fulfillments`

- `id`
- `merchant_id`
- `order_id` unique for MVP
- `branch_id`
- `type: in_store | pickup | merchant_delivery | third_party_delivery`
- `status` according to `15_DELIVERY_AND_FULFILLMENT.md`
- recipient name/phone snapshot
- address/landmark snapshot nullable
- `delivery_zone_id` nullable
- `delivery_zone_name_snapshot` nullable
- `delivery_fee bigint` default 0
- requested/scheduled time nullable
- dispatched/delivered/picked-up timestamps nullable
- provider and external reference nullable
- failure reason nullable

`orders.total` calculation includes fulfillment/delivery charge through a defined order adjustment/charge field. Do not hide delivery fee inside product lines.

### `delivery_zones` — P1

- merchant/branch
- name
- active
- fee
- minimum order nullable
- estimate text/minutes nullable
- simple service-description fields for initial implementation
- geospatial geometry only when actual zone validation is implemented

## 18. Returns and exchanges

### `returns`

- `id`
- `merchant_id`
- `branch_id`
- `order_id`
- human return number
- `status: draft | accepted | completed | cancelled`
- `resolution: refund | customer_credit | exchange | no_refund`
- reason code/note
- created/approved/completed actors and timestamps
- optional linked replacement order id for exchange

### `return_items`

- `return_id`
- `order_item_id`
- `variant_id` snapshot/reference
- quantity
- original net unit amount snapshot/allocation
- `condition` optional
- `disposition: restock | damaged | discard | supplier_return` (supplier return P2)

Unique/constraint logic must ensure cumulative returned quantity does not exceed eligible fulfilled quantity.

Refunds reference return/order/payment as appropriate, but a return can exist without immediate cash refund. Exchange is represented as return + linked replacement order, not mutation of original order line.

## 19. Customer payment allocation — P1

If later customer payments may cover multiple open orders, add:

### `customer_payment_allocations`

- `merchant_id`
- `payment_id`
- `order_id`
- `amount bigint`
- timestamps

Allocation sum cannot exceed payment amount and cannot overpay an order beyond policy.

Canonical P1 due-date model: add `orders.payment_due_date date nullable` for ordinary order receivables and `customer_ledger_entries.due_date date nullable` for opening/manual receivable entries. `customers.default_due_days` may populate the order due date at completion. Do not create a second receivables truth table unless a later accounting redesign requires it.

## 20. Supplier finance — P1

### `supplier_payments`

- merchant/branch
- supplier
- amount/currency
- method
- reference
- paid_at
- created_by
- idempotency/provider fields where relevant

### `supplier_payment_allocations`

- supplier payment id
- purchase order id
- amount

Purchase receiving status and supplier payment status remain independent.

## 21. Messaging and campaigns

### `notification_jobs` / `message_jobs`

Durable outbound job fields defined in `14_NOTIFICATIONS_AND_MESSAGING.md`, including dedupe key, business entity, provider status, attempts and next-attempt time.

### `customer_segments` — P1

- merchant
- name
- deterministic rule definition/version
- created_by
- active/archive

### `campaigns` — P1

- merchant
- name
- template id
- segment snapshot/reference
- lifecycle status
- scheduled_at/timezone
- created/approved actors
- counts and timestamps

### `campaign_recipients` — P1

- campaign
- customer
- destination/provider identity
- eligibility/suppression snapshot
- send job/message reference
- status
- timestamps/errors

Consent/suppression is rechecked at send time.

## 22. Import/export jobs — P1

### `import_jobs`

Fields/lifecycle defined in `16_IMPORT_EXPORT_AND_MIGRATION.md`. Source files live in protected Storage. Row-level validation results may be stored in normalized rows or a protected result artifact depending on scale.

### `import_rows` optional

Use when resumable row-level commits require it:

- job id
- row number/key/checksum
- normalized payload safe subset
- action/status
- error code/details
- resulting entity id

Opening inventory imports generate `opening_balance` movement type. Add this canonical stock movement type if not already present.

## 23. Platform subscription extensions

`merchant_subscriptions` supports the canonical lifecycle from `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`: `trialing`, `active`, `past_due`, `grace_period`, `suspended`, `cancelled`, `expired`.

Entitlements are normalized/server-resolved and clients never author them. Provide a client-safe entitlement snapshot/view/function with resolved boolean/numeric entitlements, usage where relevant, snapshot version and server-issued validity/refresh timestamps for offline Sugu Business clients.

Downgrade must preserve existing merchant rows even when the new plan limit is below current usage. Server commands block growth/new gated actions instead of deleting data. Billing-provider references belong in platform tables, never merchant sales `payments`. Historical plan/price versions remain referentially stable for grandfathered subscriptions.

## 24. Deletion, archival and retention rules

- Products/customers/suppliers are normally archived, not hard-deleted after transactional use.
- Orders, order items, stock movements, accepted returns, payments/refunds, cash movements and audit logs are immutable historical records except narrowly defined correction/reversal metadata.
- Draft entities may be deleted only when no dependent immutable records exist and audit/product policy permits it.
- Customer PII deletion/anonymization, if required, must preserve financial/inventory integrity through safe redaction rather than deleting transaction rows.
- Public access tokens may be revoked without deleting the underlying order.

## 25. Additional integrity invariants

In addition to section 15:

1. An order has exactly one fulfillment branch in MVP.
2. Delivery address on an order is an immutable snapshot after confirmation except through an audited command before dispatch.
3. Cumulative return quantity cannot exceed fulfilled quantity.
4. Restock movements exist only for return items with restock disposition.
5. Supplier payment state never changes purchase receiving quantity.
6. Marketing opt-out always suppresses future promotional sends.
7. Import commit retries do not duplicate successful business rows.
8. Public storefront projections never expose cost/internal/private fields.
9. Fractional quantity is rejected for integer-only variants.
10. Platform subscription billing payments are never mixed with merchant customer payments.


## 26. Pricing, tax and receipt extensions

Canonical arithmetic is defined in `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`.

### `tax_profiles`

- `merchant_id`
- name/code
- integer rate representation (e.g. basis points)
- active
- timestamps

Merchant settings include `prices_include_tax boolean`. Product/variant references merchant/default tax profile as needed.

`order_items` additionally snapshot the effective tax rate/code required to reproduce historical totals.

Order-level discounts must be allocated immutably to item lines or stored in normalized `order_adjustments` + `order_adjustment_allocations` rows so partial returns/refunds and product reporting can reproduce net value.

If normalized adjustments are used:

### `order_adjustments`

- merchant/order
- type: `discount | delivery_fee | charge | promotion`
- source/reason/code nullable
- amount bigint with documented sign convention
- created_by/source

### `order_adjustment_allocations`

- adjustment id
- order item id nullable for non-merchandise charges
- amount bigint

Human order numbers are generated server-side under a concurrency-safe unique constraint. They are display references, never public authorization tokens.


## 27. Cash-session ownership invariant

For MVP, `cash_sessions` are scoped to merchant + branch + opening staff user, with optional `device_id` for diagnostics. Enforce at most one open session per `(merchant_id, branch_id, opened_by)` using a partial unique index or equivalent transaction-safe constraint.

Cash payments/eligible cash expenses link to the actor's open session when cash tracking is enabled. Shared physical register/till modeling is not MVP and must not be invented implicitly.


## 28. Merchant settings, tags and catalog refinements

### `merchant_settings`

Use a one-to-one row keyed by `merchant_id` for core queryable operational policies instead of hiding them in arbitrary JSON. Baseline fields:

- `prices_include_tax boolean`
- `default_tax_profile_id` nullable
- `negative_stock_policy: block | allow` (normal online policy)
- `customer_credit_enabled boolean`
- `cash_session_required boolean`
- `default_low_stock_threshold numeric(14,3)` nullable
- `default_online_branch_id`
- `allow_pickup boolean`
- `allow_merchant_delivery boolean`
- `default_delivery_fee bigint`
- receipt footer/text settings that need querying may be columns; purely presentational extras can remain safe JSON

Currency and timezone live on `merchants`. After the first finalized financial transaction, currency must not be changed through ordinary merchant UI. Changing historical timezone/currency semantics requires a migration/admin process rather than a simple settings update.

### `branch_opening_hours`

- merchant/branch
- day of week
- open/closed flag
- opening/closing local times; support multiple intervals later if needed

Temporary closure may be a branch/storefront override with start/end/reason.

### Product tags

`product_tags`:

- merchant
- name
- slug
- archived_at

`product_tag_links`:

- merchant
- product
- tag
- unique `(product_id, tag_id)`

`products` may additionally have `featured_sort_order integer nullable` for the simple MVP/P1 storefront featured list.

`product_variants` may override `low_stock_threshold` when a variant-specific threshold is needed; otherwise inherit product/merchant default.

### Customer tags

`customer_tags`:

- merchant
- name
- archived_at

`customer_tag_links`:

- merchant
- customer
- tag
- unique `(customer_id, tag_id)`

Extend customer marketing state with:

- `marketing_opt_in_source` nullable
- `marketing_opt_out_at` nullable
- `marketing_opt_out_source` nullable

An effective opt-out always overrides an older opt-in for promotional eligibility.

### Ledger sign conventions

`customer_ledger_entries.amount`: positive increases customer debt/merchant receivable; negative decreases it.

`cash_movements.amount`: store a positive magnitude; `movement_type` determines inflow/outflow direction. Do not mix signed and type-directed cash rows.


## 29. Merchant payment-method configuration

### `merchant_payment_methods`

One row per configured merchant payment option/provider account presentation:

- `id`
- `merchant_id`
- optional `branch_id` when method is branch-specific; null means merchant-wide
- `method: cash | mobile_money | bank_transfer | card | other`
- `provider` nullable
- `display_name`
- `active boolean`
- `available_pos boolean`
- `available_front_office boolean`
- `instructions` safe customer-visible text nullable
- `account_display` safe masked/display identifier nullable
- `requires_reference boolean`
- `sort_order`
- `integration_mode: manual | integrated`
- secret credential reference/key name nullable, server-only/not exposed through normal RLS projections
- timestamps

`payments` reference the selected config id where useful and still snapshot `method`/`provider` so history survives config changes.

For Mali integrated mobile money, the canonical provider value is `orange_money`. An integrated Orange Money method references `payment_provider_connections`; `merchant_payment_methods` contains only safe presentation/availability metadata. Orange Client Secret/access tokens never live in this table.

Manual methods never store a PIN, private key, API token or provider secret in customer-readable instructions/config columns. Integrated-provider secrets live in trusted server secret storage/vault/environment strategy.

## 30. WhatsApp connection lifecycle

Extend `whatsapp_accounts.status` with a canonical lifecycle such as:

- `disconnected`
- `connecting`
- `active`
- `degraded`
- `error`
- `disabled`

Store safe health metadata:

- last verified/webhook received time
- last successful outbound time
- last safe error code/summary
- provider account/display identifiers

Disconnecting an account stops new provider operations but does not delete historical conversations/orders/messages required for merchant records. Provider credentials remain server-side.

## Orange Money provider persistence

Add the provider-integration tables defined in `29_ORANGE_MONEY_API_INTEGRATION.md`:

- `payment_provider_connections`
- `payment_provider_attempts`
- `payment_provider_events`
- separate `subscription_payment_attempts` / `subscription_payments` for Sugu billing

Standardize commerce `payments` with:

- `provider = 'orange_money'` when API-verified or Orange-specific manual record
- `provider_attempt_id` nullable
- `source: manual | provider_api`
- provider reference uniqueness sufficient to prevent double-crediting

RLS/security requirements:

- merchant users can only access their tenant's safe connection metadata and attempts according to capability
- credential values/access tokens are never exposed via tenant tables/RLS
- secret references are server-only metadata
- provider event payload retention is minimized and sanitized
- Sugu platform subscription billing rows are not tenant-commerce payment rows

See `29_ORANGE_MONEY_API_INTEGRATION.md` for full fields/state rules.
