# Domain Commands and Canonical Errors

Status: Canonical transaction/API behavior

## 1. Why commands exist

A domain command is a transactional operation that protects one or more business invariants. Clients must not reproduce these invariants with sequences of independent CRUD calls.

Each command must define:

- authenticated actor or trusted integration identity
- tenant/merchant context
- input schema
- authorization capability
- transaction boundary
- idempotency behavior
- output contract
- domain events
- audit behavior
- retry classification
- offline eligibility

RPC/function names below are canonical logical names. Physical SQL naming may add schema prefixes, but changing semantics requires an ADR/update to this document.

## 2. Common command envelope

Recommended logical input fields for commands that can retry:

```ts
{
  merchantId: string;
  branchId?: string;
  idempotencyKey: string;
  expectedVersion?: number;
  payload: ...;
}
```

Recommended output:

```ts
{
  ok: true;
  entityId: string;
  version?: number;
  result: ...;
  eventIds?: string[];
}
```

Failures use canonical error codes and machine-readable details; do not branch application logic on localized human strings.

## 3. Sales and order commands

### `complete_pos_sale`

Capability: `sale.complete`

Input:

- merchant/branch
- client order id
- cart item variant ids and quantities
- immutable quoted prices/discount request
- optional customer
- payment entries
- credit/balance-due request
- idempotency key

Transaction invariants:

- variants belong to merchant and are sellable
- prices/discount permissions validated server-side
- stock policy enforced
- one canonical order and item snapshots created
- payment records created
- stock movements created exactly once
- customer receivable updated/derivable when balance remains
- cash movement created when cash session policy requires it
- audit/domain events emitted

Offline: **yes**, through durable SQLite outbox.

### `create_whatsapp_order`

Trusted front-office server or approved authenticated/public RPC boundary.

Validates cart/price/fulfillment/customer and creates `channel=whatsapp` order idempotently. Default reservation occurs on confirmation, not submission.

Offline mobile: no.

### `confirm_order`

Capability: `order.confirm_whatsapp`

Allowed from `pending_confirmation` only.

Atomically:

- validates availability
- creates/activates reservations
- transitions order to `confirmed`
- appends status history
- emits `order.confirmed`
- queues transactional notification event/job

### `start_preparing_order`

Allowed `confirmed -> preparing`.

### `mark_order_ready`

Allowed `preparing -> ready`.

For merchant delivery, `ready` means ready for dispatch. For pickup, ready for customer pickup.

### `dispatch_order`

P1/when delivery workflow enabled. Sets delivery state `out_for_delivery` without marking order fulfilled.

### `fulfill_order`

Capability: `order.fulfill`

Allowed from appropriate confirmed/preparing/ready state according to merchant workflow. Atomically consumes reservations and writes sale stock movements exactly once.

### `cancel_order`

Capability depends on current status.

Atomically:

- validates legal transition
- releases active reservations
- preserves payments; if paid, marks refund action required rather than inventing an automatic refund unless policy explicitly supports it
- appends status history
- emits event/notification job

## 4. Payment commands

### `record_payment`

Capability: `payment.record`

Validates:

- order/customer relationship
- amount > 0
- currency matches
- payment does not exceed balance unless overpayment policy exists
- method/provider fields
- duplicate provider reference rules

Creates one payment and updates derived payment state.

### `apply_customer_payment`

P1 customer statement workflow. Applies payment to one or more open orders deterministically; allocation details are stored.

### `refund_payment`

Capability: `refund.create`

Requires original payment. Refund amount cannot exceed refundable remainder. Integrated providers run external refund through trusted integration and reconcile provider state; local records must distinguish `requested`, `succeeded`, and `failed`.

### `void_unsettled_payment`

Only for methods/states where no funds were actually settled.

## 5. Return/exchange commands

### `create_return`

Capability: `return.create`

Input includes original order, items, quantities, reasons, dispositions, and resolution.

Invariants:

- quantity returned over lifetime cannot exceed fulfilled quantity minus prior returns
- restock only creates positive movement for `restock` disposition
- damaged/discarded items do not increase sellable stock
- original order/item history remains immutable

Resolution may create refund request, customer credit, or link to replacement order.

### `create_exchange`

P1. Creates a return plus a new replacement sale/order link. Price difference becomes payment due or refund/credit; never mutate original order line.

## 6. Inventory commands

### `adjust_inventory`

Capability: `inventory.adjust`

Input: branch, variant, delta, reason code, note, idempotency key.

Writes movement + level update transactionally. Negative resulting on-hand rejected unless merchant policy and actor permission allow override.

Offline: safe only if conflict policy accepts server-time application; MVP agent should follow `06_OFFLINE_SYNC_AND_EVENTS.md`.

### `reserve_inventory`

Normally internal to order confirmation. No arbitrary UI use.

### `release_inventory_reservation`

Internal to cancellation/expiry.

### `apply_stock_count`

Capability: `stock_count.apply`.

Calculates differences from server expected snapshot/current policy and creates adjustment movements. Never assigns raw on-hand directly.

### `send_stock_transfer`

P1 operational UI. Deducts source through `transfer_out` and moves transfer to in-transit state.

### `receive_stock_transfer`

Adds destination `transfer_in` based on received quantity and preserves discrepancy.

## 7. Purchasing commands

### `place_purchase_order`

Validates supplier/items/costs and transitions draft -> ordered.

### `receive_purchase_order`

Capability: `purchase.receive`.

Supports partial receive. Each accepted receipt creates purchase-receipt movements and updates received quantities atomically. Cannot receive more than allowed without explicit over-receipt policy.

### `record_supplier_payment`

P1. Capability `supplier_payment.record`; creates supplier payment/allocation without changing inventory receipt status.

## 8. Cash/expense commands

### `open_cash_session`

MVP: only one open session per `(merchant, branch, opening staff user)`. `device_id` may be stored for diagnostics but is not the ownership key. Opening amount is stored immutably. Shared register/till sessions are a later explicit extension.

### `record_cash_movement`

Manual cash in/out requires reason and capability. Linked sale/expense movements are system-generated, not duplicated manually. Cash movement amounts are positive magnitudes; movement type determines inflow/outflow.

### `close_cash_session`

Calculates expected cash server-side from opening + linked movements. Stores actual count and variance. Large variance may return `APPROVAL_REQUIRED` or mark `pending_approval` according to policy.

### `create_expense`

May be offline/idempotent. If paid from current cash session, associated cash outflow is created in the same accepted transaction.

## 9. Customer commands

### `merge_customers`

Capability `customer.merge`, P1 UI.

Must produce merge audit metadata and maintain redirect/alias mapping from duplicate IDs. Never merge automatically merely because names are similar.

### `adjust_customer_credit`

Elevated capability, mandatory reason, audit log.

## 10. Import commands

Defined in `16_IMPORT_EXPORT_AND_MIGRATION.md`:

- `validate_import`
- `commit_product_import`
- `commit_opening_inventory_import`
- `commit_customer_import`
- `commit_opening_balance_import`

Bulk commits must be restartable/idempotent and produce row-level result reports.

## 11. Canonical error codes

### Authentication/authorization

- `AUTH_REQUIRED`
- `SESSION_EXPIRED`
- `MERCHANT_ACCESS_DENIED`
- `MEMBERSHIP_DISABLED`
- `BRANCH_ACCESS_DENIED`
- `PERMISSION_DENIED`
- `APPROVAL_REQUIRED`

### Validation/domain state

- `VALIDATION_FAILED`
- `ENTITY_NOT_FOUND`
- `ENTITY_ARCHIVED`
- `STATE_TRANSITION_INVALID`
- `VERSION_CONFLICT`
- `DUPLICATE_COMMAND`
- `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`

### Catalog/inventory

- `PRODUCT_NOT_SELLABLE`
- `VARIANT_NOT_SELLABLE`
- `PRICE_CHANGED`
- `INSUFFICIENT_STOCK`
- `NEGATIVE_STOCK_BLOCKED`
- `RESERVATION_EXPIRED`
- `STOCK_COUNT_ALREADY_APPLIED`
- `TRANSFER_STATE_CONFLICT`

### Orders/returns

- `ORDER_ALREADY_FULFILLED`
- `ORDER_ALREADY_CANCELLED`
- `ORDER_STATE_CONFLICT`
- `RETURN_QUANTITY_EXCEEDED`
- `RETURN_NOT_ALLOWED`

### Payments/credit

- `PAYMENT_EXCEEDS_BALANCE`
- `PAYMENT_REFERENCE_DUPLICATE`
- `PAYMENT_PROVIDER_PENDING`
- `PAYMENT_PROVIDER_FAILED`
- `REFUND_EXCEEDS_REFUNDABLE`
- `CUSTOMER_CREDIT_DISABLED`
- `CREDIT_LIMIT_EXCEEDED`

### Cash/purchase

- `CASH_SESSION_REQUIRED`
- `CASH_SESSION_ALREADY_OPEN`
- `CASH_SESSION_NOT_OPEN`
- `PURCHASE_ALREADY_RECEIVED`
- `PURCHASE_RECEIVE_QUANTITY_EXCEEDED`

### Sync/integration

- `OFFLINE_NOT_SUPPORTED_FOR_COMMAND`
- `SYNC_CONFLICT`
- `WEBHOOK_SIGNATURE_INVALID`
- `WEBHOOK_ALREADY_PROCESSED`
- `INTEGRATION_UNAVAILABLE`
- `RATE_LIMITED`

### Monetization/subscription

- `ENTITLEMENT_REQUIRED`
- `PLAN_LIMIT_REACHED`
- `SUBSCRIPTION_PAST_DUE`
- `SUBSCRIPTION_SUSPENDED`
- `SUBSCRIPTION_EXPIRED`
- `SUBSCRIPTION_VERIFICATION_REQUIRED`
- `INVALID_PLAN_VERSION`
- `SUBSCRIPTION_STATE_CONFLICT`
- `BILLING_EVENT_ALREADY_PROCESSED`

## 12. Error response shape

Recommended:

```ts
type DomainError = {
  code: string;
  messageKey: string;
  retryable: boolean;
  fieldErrors?: Record<string, string[]>;
  details?: Record<string, unknown>;
  correlationId?: string;
};
```

Do not expose SQL errors, secret provider payloads, stack traces, or cross-tenant identifiers to clients.

## 13. Retry rules

Retryable examples:

- transient network
- `RATE_LIMITED` with backoff
- integration/provider temporary failure
- server 5xx when idempotency key is stable

Not automatically retryable:

- permission denied
- validation failed
- state conflict
- insufficient stock
- price changed requiring customer review

## 14. Command test requirement

Every command must have tests for:

1. happy path
2. unauthorized role
3. cross-tenant attempt
4. duplicate idempotent retry
5. invalid state
6. invariant-specific failure
7. transaction rollback/no partial writes
8. domain event/audit output when applicable

## Orange Money provider commands

Canonical server-side orchestration commands:

### `create_provider_payment_attempt`

Creates the local idempotent attempt before Orange API submission. Does not mark an order paid.

### `record_provider_payment_result`

Consumes a verified/normalized Orange result. Enforces provider-reference uniqueness and updates/creates the canonical commerce payment exactly once.

### `reconcile_provider_payment_attempt`

Queries/processes current provider evidence for stuck/nonterminal attempts and converges on the same result command.

### `record_subscription_provider_payment_result`

Equivalent idempotent reconciliation for Sugu billing only; cannot write merchant-commerce `payments`.

Add canonical errors from `29_ORANGE_MONEY_API_INTEGRATION.md`, including `PAYMENT_PROVIDER_*`, `ORANGE_MONEY_*`, `PAYMENT_REFERENCE_CONFLICT`, `PAYMENT_CONFIRMATION_DELAYED` and `PAYMENT_ATTEMPT_EXPIRED`. Raw Orange text/status values are never business-logic conditionals.
