# Offline Sync, Idempotency and Domain Events

## 1. Goal

A merchant must be able to keep operating through unstable connectivity without creating duplicate sales, corrupted inventory or missing money records.

Offline support is a domain architecture concern, not a UI cache feature.

---

## 2. Local SQLite responsibilities

Persist the operational subset required for offline-capable **mobile and Electron desktop** workflows:

- selected merchant/branch identity
- catalog + variants
- inventory snapshot
- customers needed recently/search cache
- recent orders
- local drafts
- outbox commands
- sync cursor/state
- lightweight app settings

Do not automatically mirror every remote table, especially high-volume WhatsApp messages/audit logs.

---

## 3. Local schema namespaces

Suggested local tables:

- `local_products`
- `local_variants`
- `local_inventory`
- `local_customers`
- `local_orders`
- `local_order_items`
- `local_outbox`
- `local_sync_state`
- `local_conflicts`

All local business rows include `merchant_id`; switching merchant must never reveal cached rows from another merchant.

---

## 4. Outbox command model

```text
id uuid
merchant_id uuid
command_type text
aggregate_id uuid
idempotency_key uuid/text
payload json
created_at
attempt_count
next_attempt_at
status: pending | sending | succeeded | blocked | failed
last_error_code
last_error_message
```

Examples:

- `sale.complete`
- `expense.create`
- `product.upsert`
- `customer.upsert`
- `stock.adjust`

Each command must be safely retryable.

---

## 5. Offline sale sequence

1. User builds sale from local catalog/inventory snapshot.
2. App generates order UUID and idempotency key before commit.
3. App writes local order, items, payment draft and outbox command in one SQLite transaction.
4. UI marks order `pending_sync` locally.
5. On reconnect, sync worker sends command.
6. Server command checks idempotency key.
7. If new, server executes entire sale transaction.
8. Server returns canonical order/payment/stock response.
9. Local rows reconcile to canonical response.
10. Outbox row marked succeeded.

If app crashes after step 3, the outbox remains and resumes later.

---

## 6. Server idempotency

For any command that can create money/stock/order effects:

- require a caller-generated idempotency key
- scope key by merchant + command family
- compare request hash if same key is reused
- return original successful result on retry
- reject same key with materially different payload

Do not rely solely on external provider message IDs for internal user commands.

---

## 7. Pull synchronization

Preferred pattern:

- maintain `updated_at` and deletion/archive markers
- request deltas after last successful cursor/time with deterministic tie-breaker
- apply local upserts in transaction
- advance cursor only after successful apply

For large/high-write tables, move to sequence-based change feed or event cursor rather than timestamp-only sync if needed.

Realtime can prompt a pull/invalidation but must not be the only correctness mechanism.

---

## 8. Conflict policy by domain

### Inventory

Never “merge” absolute stock edits. Server stock movement ledger wins. Offline stock operations are commands with deltas/reasons and may be rejected if preconditions fail.

### Orders

State machine wins. If remote order changed while local action was pending, command returns conflict and latest order. User resolves with legal next action.

### Completed offline POS sale policy — canonical MVP rule

A sale that the cashier **completed while offline** represents a real-world commercial event and must not later disappear merely because server price or stock changed during disconnection. Therefore:

- the offline-capable client outbox (mobile or desktop) captures the product/variant IDs plus immutable unit price, tax, discount and cost/input snapshots used at local completion
- server sync honors the authorized local sale price/tax snapshot; a later catalog price edit does not reject the sale
- local UI must enforce the last known merchant discount/permission policy as far as cached authorization allows
- server still validates tenant, membership validity, idempotency, entity ownership and payload integrity
- if concurrent activity means accepted stock would fall below normal negative-stock policy, the server **accepts the completed offline sale and flags an inventory reconciliation incident** rather than deleting/rejecting the real sale
- the resulting stock ledger may temporarily show negative on-hand until merchant reconciles it
- the dashboard/sync diagnostics surfaces the conflict clearly

This is a narrow exception for already-completed offline POS sales. Online sales, WhatsApp confirmation, manual stock adjustments and other commands continue to enforce normal negative-stock policy.

If a membership was disabled before synchronization, the server should normally accept only commands whose trusted local creation timestamp/device/session proves they were created while the actor had a valid cached session, according to a security policy implemented and tested during the offline milestone. If this cannot be proven safely in MVP, require a manager reconciliation path rather than silently discarding the sale.

### Payments/refunds

Append-only commands. Duplicate prevention through idempotency. Never last-write-wins.

### Products/catalog

For ordinary text/price edits, use optimistic concurrency (`updated_at` or version). On conflict, show latest server values and let user reapply changes. Critical price conflict should not silently overwrite.

### Customers

Field-level merge can be conservative; phone/identity conflict requires user resolution.

### Expenses

Create is append-only/idempotent. Finalized expense edits should be versioned/audited or void+replacement depending business rule.

---

## 9. Server domain events

Every significant domain command emits an event in the same database transaction.

Event envelope:

```json
{
  "id": "uuid",
  "merchant_id": "uuid",
  "aggregate_type": "order",
  "aggregate_id": "uuid",
  "event_type": "order.confirmed",
  "occurred_at": "timestamp",
  "actor_user_id": "uuid-or-null",
  "payload": {}
}
```

Events are facts, past tense, immutable.

---

## 10. Integration jobs

Domain events that require side effects create queued jobs, e.g.:

```text
order.confirmed
  -> whatsapp.send_order_confirmation

order.ready
  -> whatsapp.send_ready_message

stock.changed
  -> optional cache/catalog invalidation
```

A failed WhatsApp notification must not roll back a valid order confirmation. Transaction commits business fact; integration job retries independently.

---

## 11. Retry policy

For transient failures:

- exponential backoff with jitter
- maximum attempt limit
- dead-letter/dead status
- observable last error
- manual retry tool for platform operators later

For validation/permission/conflict errors:

- mark blocked, not endlessly retrying
- surface actionable user message

---

## 12. Sync worker triggers

Run sync when:

- app starts/resumes
- network reconnects
- user manually taps retry
- after local command commit while online
- periodic lightweight foreground interval if useful

Background execution is best-effort only. Correctness must not depend on OS allowing a background task at a specific time.

---

## 13. Sync diagnostics screen

Expose to merchant/support:

- connection state
- last successful sync
- pending command count
- blocked command count
- retry button
- app/device id
- schema/app version

Do not expose raw auth tokens or sensitive webhook data.

---

## 14. Schema migration of local database

Local SQLite migrations must be versioned and tested from previous released versions.

Never drop an outbox column/table before all pending commands have a migration path.

---

## 15. Offline feature policy for MVP

Required offline:

- view cached catalog/inventory
- create in-store sale
- create customer
- create expense
- product draft/edit with conflict handling

May require connectivity initially:

- WhatsApp order confirmation if current stock cannot be trusted safely
- refunds tied to external payment provider
- cash-session close if server reconciliation required
- staff/permission changes
- integration settings

Document any such limitation honestly in the product UI and `PROGRESS.md`.


## 16. Offline policy for newly specified domains

- **Returns/refunds:** MVP requires connectivity for refund/provider-sensitive actions. A return draft may be local, but final acceptance should be online unless deterministic offline eligibility and cumulative-return conflict handling are implemented.
- **Exchange:** P1; online completion by default because it combines return, stock, new sale and payment difference.
- **Fulfillment status:** pickup/delivery transitions require server acceptance; do not allow irreversible delivered/fulfilled state to exist only locally.
- **Customer later payments:** online by default for MVP/P1 unless a durable payment outbox with duplicate-reference controls is implemented.
- **Supplier payments:** online by default.
- **Campaign send/schedule:** server-only; never queue promotional sends solely in device-local storage.
- **Imports/exports:** server job; local client can upload/monitor but not be the sole execution engine.

If a future release makes any of these offline-capable, update this file and add conflict/idempotency tests before enabling UI.


## 16. Electron desktop sync parity

Electron desktop reuses this synchronization contract. The storage adapter differs (desktop SQLite is owned by Electron main process and accessed through typed preload IPC), but command envelopes, idempotency, conflict policies, server RPCs and reconciliation outcomes remain shared with mobile.

Desktop-specific requirements:

- main process owns SQLite connections and migrations
- renderer cannot execute arbitrary SQL or access the DB file directly
- desktop outbox survives app restart and supported application upgrades
- unsynced desktop commands block destructive local-cache reset unless an explicit recovery/export procedure is used
- desktop connectivity/retry diagnostics expose pending/blocked/failed commands without leaking payload secrets
- a completed offline desktop POS sale follows the same canonical price/stock reconciliation policy as mobile
- platform-specific hardware failures (printer/scanner/file chooser) never change server idempotency or domain mutation semantics

Shared sync code should be factored into runtime-portable packages when practical; platform adapters own only SQLite/runtime integration.
---

## Monorepo sync ownership

Portable command-envelope, idempotency, retry classification and conflict-result contracts belong in `packages/sync-core`. Mobile and desktop keep separate SQLite/storage/runtime adapters inside their own applications. `sync-core` must not import Expo SQLite, Electron, filesystem APIs or a concrete database driver. Both adapters must satisfy the same contract tests where behavior is shared. See `25_MONOREPO_ARCHITECTURE.md`.

## Orange Money online-only rule

Integrated Orange Money API operations are **online-required** unless Orange later documents and contracts an offline-safe mechanism.

- offline POS may still record a manual mobile-money payment under existing manual verification policy
- manual mobile-money is not API-verified Orange Money
- provider attempts are not created offline for later silent submission unless a future ADR defines an Orange-approved durable flow
- reconnect reconciliation may query/reprocess already-created provider attempts idempotently
- provider success received after client disconnect still reconciles server-side and updates the order on next sync

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
