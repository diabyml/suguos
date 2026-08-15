# Import, Export and Merchant Migration

Status: Canonical bulk-data behavior

## 1. Goals

Real merchants must be able to adopt Sugu OS without manually re-entering hundreds of products, opening stock values, and customers. Bulk operations must be safe, reviewable, restartable, tenant-scoped, and auditable.

MVP requires CSV report exports. Data imports are P1, but the schema and command design must not block them.

## 2. Import job lifecycle

Canonical states:

- `uploaded`
- `validating`
- `validation_failed`
- `ready`
- `committing`
- `completed`
- `completed_with_errors`
- `failed`
- `cancelled`

Each import job stores:

- merchant
- branch when relevant
- import type
- source file Storage path
- file checksum
- schema/template version
- uploaded/created by
- counts: total/valid/invalid/created/updated/skipped
- status/error summary
- result report Storage path
- timestamps

## 3. Two-phase import rule

Every material import uses:

1. **Validate/preview** — parse, normalize, detect errors, show intended changes.
2. **Commit** — user explicitly confirms valid rows or approved policy.

Never create business records while merely previewing a file.

## 4. Product import — P1

Supported columns should include:

- product name
- category
- description optional
- variant name/options
- SKU
- barcode
- unit of measure
- selling price
- cost price
- track inventory
- low-stock threshold
- publish/front-office visibility
- opening stock only when using the dedicated opening-inventory mode

Rules:

- template version is explicit.
- duplicate matching defaults to merchant + SKU where present.
- barcode matching can assist but must not unexpectedly overwrite another variant.
- product name alone is insufficient for silent updates.
- row action result is `create`, `update`, `skip`, or `error`.

## 5. Opening inventory import — P1

Opening inventory is not a raw assignment bypass.

For each accepted variant/branch quantity:

- create a dedicated `opening_balance` stock movement or equivalent verified ledger initialization event
- set/derive current inventory level in the same transaction
- store import job/reference and actor

If a merchant already has live inventory movements, opening-balance imports require elevated permission and explicit reconciliation mode; they must not casually replace live stock.

## 6. Customer import — P1

Columns:

- name
- phone
- email optional
- notes optional
- tags optional
- marketing consent only when the merchant can provide a valid consent state/source; otherwise default to not opted in

Normalization:

- phone validation/normalization
- duplicate preview
- conflicts require skip/new/manual resolution policy

Never infer marketing opt-in from presence in a merchant's spreadsheet.

## 7. Opening customer balance — P1

Opening receivable balance import requires:

- customer match/id
- amount
- optional due date
- reason/reference

Creates auditable opening customer-ledger entry, not a fake historical order.

## 8. Supplier import — P2

May import supplier identity/contact/default terms but must not create inventory or payables without explicit purchase/opening-balance flows.

## 9. Error report

Result CSV/JSON should include:

- source row number
- stable row key
- normalized values where safe
- action
- canonical error code
- field-specific errors
- created/updated entity id when successful

No cross-tenant data may appear in validation suggestions.

## 10. Idempotency/restartability

Committing the same import job twice must not duplicate successful rows.

Use stable import row IDs/checksums plus job idempotency. If a large import partially fails, restart only uncommitted/retryable rows or roll back the whole chunk according to documented transaction strategy.

## 11. Limits and chunking

Set implementation limits according to hosting/runtime constraints. Large files should be parsed/committed in bounded chunks through server jobs rather than a single client request.

Never keep service-role keys in the browser/mobile client to process imports.

## 12. Exports

### MVP report exports

CSV for report tables defined in `13_REPORTING_METRICS.md`.

### P1 merchant data export

Owner-authorized portable export may include:

- catalog
- inventory snapshot + movement history where practical
- customers
- orders/items
- payments/refunds
- suppliers/purchases
- expenses

Sensitive export is audited and generated server-side with expiring download authorization.

## 13. Legacy-system migration

For migration from the previously separate Boutique and WhatsApp systems:

1. Freeze/write-map legacy data sources.
2. Map merchant identities.
3. Map branches.
4. Map products/variants with legacy ID mapping table.
5. Verify opening/current stock and construct auditable opening/legacy movement representation.
6. Map customers cautiously; do not merge on fuzzy name alone.
7. Map orders and item snapshots.
8. Map payments/refunds.
9. Map WhatsApp conversations/external IDs.
10. Run reconciliation totals before cutover.
11. Switch new writes to Sugu OS canonical schema.
12. Keep rollback/export copy during agreed retention window.

## 14. Migration reconciliation checklist

Compare legacy vs new:

- product/variant counts
- active/published counts
- stock by branch/variant
- customer count and duplicate report
- order count/value by channel/date
- payment totals by method
- outstanding customer balances
- webhook/account mappings

Migration cannot be called complete while unexplained material differences remain.
