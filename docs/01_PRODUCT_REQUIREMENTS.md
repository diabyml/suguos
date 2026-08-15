# Product Requirements — Sugu OS for Mali

## 0. Canonical brand and product family

- Company: **Sugu**
- Platform: **Sugu OS**
- Back office: **Sugu Business** — mobile + desktop
- Front office: **Sugu Commerce** — storefront + WhatsApp-assisted commerce
- Canonical repository/workspace naming: `sugu-os` + `@sugu/*`

`26_BRAND_AND_LOCALIZATION.md` is authoritative for naming and localization. Public UI must not use obsolete working product names as the primary brand. Legal/trademark/domain clearance remains an owner launch task and is not assumed by this specification.

## 1. Problem

Boutique merchants often operate sales, stock, customer relationships and WhatsApp conversations as disconnected activities. A sale initiated in chat may never reduce stock correctly; in-store sales may not inform WhatsApp availability; expenses and purchases are tracked separately; and owners lack a reliable view of cash, profit and what products are moving.

Sugu OS turns those activities into one system while keeping the merchant-facing workflow lightweight.

---

## 2. Primary personas

### Merchant Owner
Needs visibility, control, staff permissions, profitability, inventory accuracy, cash accountability and remote awareness.

### Store Manager
Needs day-to-day product, order, stock, purchase, cash and staff workflows without access to platform-owner secrets.

### Cashier / Sales Staff
Needs fast checkout, product lookup, payment capture, customer lookup and limited order actions.

### Stock Manager
Needs receiving, stock counts, adjustments, low-stock lists and transfers.

### Customer
Interacts primarily through WhatsApp and public catalog/checkout links; should not require a Sugu OS account.

### Platform Operator
Needs merchant lifecycle/support tooling, feature flags, subscription status, integration health and auditability.

---

## 3. Merchant onboarding

Required onboarding path:

1. Authenticate by phone OTP. Any alternative authentication fallback is outside MVP unless explicitly added to the priority matrix.
2. Create merchant/store profile.
3. Set store name, phone, default currency `XOF`, default locale `fr-ML`, timezone `Africa/Bamako`.
4. Create first branch automatically.
5. Optionally invite staff.
6. Add first product manually, from CSV later, or import from existing WhatsApp Commerce data.
7. Connect WhatsApp Commerce account if not already connected.
8. Configure low-stock threshold and receipt/order defaults.
9. Land on dashboard with a small “next actions” checklist.

The user must be able to skip non-essential setup and return later.

---

## 4. Back-office feature scope

### 4.1 Dashboard

Show:

- Today gross sales
- Today net sales
- Orders by channel
- Cash collected
- Mobile-money/other digital payments recorded
- Outstanding customer balances
- Gross profit estimate when cost is available
- Expenses today
- Low-stock products
- Orders awaiting action
- Stock value estimate
- Recent activity
- Sync/offline state

Do not display misleading profit if COGS is missing. Label estimates clearly.

### 4.2 Catalog management

Required:

- Categories
- Products
- Variants such as size/color
- SKU/barcode fields
- Cost price
- Selling price
- Optional compare-at price
- Product image(s)
- Description
- Active/archived state
- WhatsApp-visible state
- Track-inventory toggle
- Per-variant stock
- Low-stock threshold
- Tags
- Search and filters
- Bulk archive/activate later

Rules:

- Product archival must preserve historical order lines.
- Historical order lines snapshot product name/SKU/price at sale time.
- Price changes do not mutate past orders.

### 4.3 Inventory

Required:

- Current on-hand by branch/variant
- Reserved quantity
- Available quantity = on hand - active reservations
- Stock movement ledger
- Manual adjustment with mandatory reason
- Receiving from purchases
- Sales deductions
- Return/restock movements
- Stock count workflow
- Stock transfer between branches
- Low-stock alerts
- Negative-stock policy configurable per merchant; default block unless explicitly allowed

Inventory is ledger-driven. Never “edit stock number” without creating a movement.

### 4.4 Sales / POS-like checkout

Required:

- New in-store/manual sale
- Search products and variants
- Quantity editing
- Optional customer attachment
- Per-line discount and/or order discount with permission check
- Tax field kept configurable; MVP may default to zero unless merchant config requires otherwise
- Multiple/partial payments
- Payment method selection
- Save as draft
- Complete sale
- Receipt sharing/printing hooks
- Return/refund flow
- Idempotent submission

A completed in-store sale is an `order` with channel `pos` or `manual`; do not create a separate sales truth table.

### 4.5 WhatsApp orders inbox

Required:

- New/pending WhatsApp orders
- Customer and conversation context
- Items and requested quantities
- Availability warnings
- Confirm/reject/cancel
- Mark preparing/ready/fulfilled
- Record payment
- Internal note
- Trigger customer status message through front-office integration

### 4.6 Customers

Required:

- Name
- Phone normalized to E.164 where possible
- Optional WhatsApp identifier
- Notes
- Tags
- Lifetime orders
- Lifetime spend
- Outstanding balance
- Last purchase date
- Order timeline
- Payment/credit ledger
- Consent/opt-in fields for marketing where required

Duplicate customer resolution should prefer normalized phone identity, but never silently merge two records with conflicting data.

### 4.7 Customer credit / receivables

MVP supports simple customer balances:

- An order may be partially paid.
- Outstanding amount contributes to customer balance.
- Payments can be applied later to an order.
- Manual non-order customer ledger entries require elevated role and reason.
- The system must clearly distinguish merchant receivable from platform/payment-provider settlement.

Do not implement a full accounting ledger in MVP.

### 4.8 Suppliers and purchasing

Required:

- Supplier directory
- Purchase order draft
- Items, quantities and unit costs
- Expected date
- Ordered / partially received / received / cancelled states
- Receive stock against PO
- Update inventory cost input without retroactively rewriting old COGS unless a defined costing method requires it
- Purchase payment tracking is P1; purchase status must not depend on it in MVP

### 4.9 Expenses

Required:

- Expense categories
- Amount
- Date/time
- Branch
- Vendor/payee text
- Notes
- Optional receipt image
- Payment method
- Created by staff member
- Edit/delete restriction with audit trail

### 4.10 Cash management

Required:

- Open cash session with opening float
- Cash sale inflows
- Cash expense/outflow links where applicable
- Cash-in/cash-out manual movement with reason
- Expected closing cash
- Actual counted closing cash
- Variance
- Manager note/approval for large variance later


MVP cash-session ownership rule:

- a cash session belongs to one merchant, branch and opening staff member; device id may be recorded for diagnostics
- at most one open cash session per `(merchant, branch, staff member)`
- cash payments recorded by that actor link automatically to the actor's open session when cash tracking is enabled
- if cash tracking requires a session and none is open, cash sale/payment command returns `CASH_SESSION_REQUIRED`
- multiple cashiers may have separate concurrent sessions in the same branch
- shared hardware register/till sessions are a later extension and require an ADR before changing this model

### 4.11 Staff and permissions

Roles baseline:

- `owner`
- `manager`
- `cashier`
- `stock_manager`
- `sales_staff`
- `accountant`
- `viewer`

Permissions must be capability-based in code even if roles seed default capability sets.

Examples:

- cashier: create/complete sale, view products, limited customer info, record approved payment methods
- stock_manager: inventory/purchases, no refunds or staff management
- accountant: reports/expenses/payments, no catalog publishing by default
- owner: all merchant capabilities

### 4.12 Reporting

MVP reports:

- Sales by day/week/month
- Sales by channel
- Sales by product/category
- Gross profit estimate by period
- Payment-method mix
- Outstanding receivables
- Expenses by category
- Stock valuation estimate
- Low stock
- Top/slow-moving products
- Order funnel for WhatsApp Commerce

Exports:

- CSV for table-like reports
- Shareable summary image/PDF later

---

## 5. Front-office feature scope

The WhatsApp Commerce platform owns customer-facing workflows but uses shared core data.

Required integration capabilities:

- Browse merchant catalog/availability
- Conversation/customer identity mapping
- Cart creation
- Order creation from WhatsApp or linked storefront
- Order acknowledgement
- Merchant confirmation/rejection state propagation
- Order status updates
- Payment instructions/links where configured
- Receipt/status messaging
- Product back-in-stock or low-stock-related campaign triggers only when merchant explicitly enables them
- Customer re-engagement/marketing subject to opt-in and platform rules

---

## 6. Unified end-to-end flows

### Flow A — Product becomes sellable on WhatsApp

1. Merchant creates product in mobile back office.
2. Product and variant rows are saved to canonical database.
3. Inventory level exists for branch.
4. Product is marked WhatsApp-visible.
5. Front office reads the same catalog projection.
6. Customer sees current price and availability.

Acceptance: no second product creation or synchronization database is allowed.

### Flow B — WhatsApp order to fulfillment

1. Customer builds cart.
2. Front office creates order with `channel=whatsapp` and client/external idempotency key.
3. Merchant mobile receives new-order update/notification.
4. Merchant confirms order.
5. Server transaction creates inventory reservation(s).
6. Front office sends confirmation to customer.
7. Merchant records payment if received.
8. Merchant fulfills order.
9. Reservation converts/releases and stock movement records final deduction.
10. Analytics count sale exactly once.

### Flow C — In-store sale affects WhatsApp availability

1. Cashier completes POS sale while online or offline.
2. Local app records pending command if offline.
3. On server acceptance, sale stock movement is committed.
4. Shared available quantity changes.
5. Front office stops showing unavailable variants or marks them unavailable based on merchant settings.

### Flow D — Purchase receiving

1. Stock manager opens PO.
2. Receives quantities.
3. Server transaction writes receipt state + stock movements.
4. Inventory increases.
5. WhatsApp availability updates automatically.

### Flow E — Refund/return

1. Authorized staff selects original paid order.
2. Selects lines/amount and restock disposition.
3. Refund record created; payment refund status updated.
4. If restock approved, a positive stock movement is created.
5. Order/payment metrics adjust without deleting original history.

---

## 7. State machines

### Order status

```text
draft
  -> pending_confirmation
  -> confirmed
  -> preparing
  -> ready
  -> fulfilled

pending_confirmation -> cancelled
confirmed            -> cancelled (subject to policy)
preparing             -> cancelled (manager permission recommended)
ready                 -> cancelled (manager permission recommended)
```

POS/manual orders may go directly from `draft -> fulfilled` within one transactional command.

Do not allow arbitrary status updates from clients. State transitions go through domain commands.

### Payment status

- `unpaid`
- `partial`
- `paid`
- `partially_refunded`
- `refunded`

This should be derived from payment/refund totals where possible, not blindly client-authored.

### Purchase order status

- `draft`
- `ordered`
- `partially_received`
- `received`
- `cancelled`

---

## 8. Money, quantity and time rules

- Default currency: `XOF`.
- Money columns: integer (`bigint`) in currency minor units; no floating point.
- Quantities: `numeric(14,3)` unless product is constrained to integer units in validation.
- All database timestamps: `timestamptz` UTC.
- Default merchant timezone: `Africa/Bamako`.
- Client displays localized local time; reports query explicit merchant-local period boundaries.
- All percentage calculations use decimal/numeric types with explicit rounding rules.

---

## 9. Localization and accessibility

`26_BRAND_AND_LOCALIZATION.md` is the canonical localization specification.

MVP:

- complete French (Mali) production UI using locale `fr-ML`
- `@sugu/i18n` shared localization package established in Milestone 0
- no hardcoded production-facing strings in critical flows; domain/API logic uses stable codes rather than localized messages
- user/merchant locale persistence and deterministic fallback to `fr-ML`
- locale-aware XOF, number, quantity, date and time formatting using `Intl`-based helpers
- bundled French resources for offline mobile/desktop use
- pseudo-localization/resource tests to catch clipping and missing/hardcoded copy
- English developer/internal diagnostic strings may exist but are not a substitute for localized production UI
- large tap targets and legible numerals
- critical actions should not rely on color alone
- forms should work with low literacy: short labels, sensible defaults, icons plus text where useful

P1:

- complete human-reviewed Bambara (Mali) coverage using `bm-ML` across Sugu Business and Sugu Commerce
- customer preferred locale and localized transactional template selection
- Bambara receipt/customer-document presentation where supported

P2:

- optional English user-facing locale and additional regional locales
- multilingual merchant-authored catalog content only through an explicit future content-translation model

---

## 10. Product metrics

Activation:

- merchant created first product
- merchant completed first sale
- merchant connected WhatsApp Commerce
- merchant received first WhatsApp order

Engagement:

- weekly active merchants
- orders per active merchant
- percentage of orders captured digitally
- inventory adjustment frequency
- report usage

Commerce:

- gross merchandise value processed through order system
- paid order count
- average order value
- WhatsApp order conversion
- repeat-customer rate

Quality:

- sync failure rate
- webhook processing failure rate
- duplicate-order rate
- inventory inconsistency incidents
- crash-free sessions

---

## 11. MVP release acceptance

Release candidate is blocked unless all are true:

- Cross-merchant RLS tests pass.
- Owner can create merchant/product/customer.
- Inventory ledger works for purchase, sale, adjustment and return.
- POS/manual sale can complete offline and sync later without duplication.
- WhatsApp-created order appears in mobile back office.
- Confirming WhatsApp order creates correct reservation.
- Fulfillment reduces stock once.
- Cancelling order releases reservation.
- Partial and full payments update balances correctly.
- Expense and cash session workflows function.
- Core dashboard metrics reconcile against database fixtures.
- Audit logs exist for sensitive changes.
- Push/deep link behavior for new orders works on at least Android production-like build.
- `PROGRESS.md`, migrations and tests are current.


## 12. Fulfillment and delivery requirements

Canonical policy is defined in `15_DELIVERY_AND_FULFILLMENT.md`. MVP supports:

- in-store sale
- customer pickup
- merchant delivery
- exactly one fulfillment branch per order
- immutable delivery/pickup snapshot on the order
- delivery fee as an explicit order charge
- ready/pickup/out-for-delivery/delivered operational states where applicable

MVP does not split one order across branches. Third-party courier adapters are P1.

## 13. Returns, refunds and exchanges

A **return** represents merchandise coming back. A **refund** represents money returned. They are linked but not interchangeable.

MVP requires:

- full or partial return against original fulfilled order
- returned quantity cannot exceed fulfilled quantity net of prior returns
- reason and item disposition
- dispositions: `restock`, `damaged`, `discard`
- refund resolution where money is returned
- original order/item history remains immutable
- restock creates explicit positive stock movement only when disposition permits it

P1 adds structured exchange: return original item + create linked replacement order/sale + settle price difference.

## 14. Units of measure and product quantity behavior

Every sellable variant has an effective unit of measure. Baseline unit codes:

- `piece`
- `pack`
- `box`
- `kg`
- `g`
- `liter`
- `ml`
- `meter`
- `other`

A variant declares whether fractional quantity is allowed. Integer-only items reject fractional sale/purchase/count quantities server-side.

## 15. Merchant adoption/import requirements

P1 must support safe bulk onboarding described in `16_IMPORT_EXPORT_AND_MIGRATION.md`:

- product/variant import
- opening inventory import through ledger opening movements
- customer import
- opening customer receivable balances
- validation preview before commit
- row-level result/error report
- idempotent restartable commits

CSV report export remains MVP.

## 16. Extended customer receivables

MVP includes outstanding balance and later payment against open orders. P1 adds:

- credit limit
- due date
- overdue balance
- customer statement
- allocation of later payment across open orders
- debt-payment receipt
- WhatsApp reminder action subject to messaging policy

## 17. Supplier balances

Supplier purchasing inventory status is independent from supplier payment status.

P1 adds:

- supplier balance/payable
- partial supplier payments
- payment allocations
- due date/overdue view
- supplier statement

Do not convert Sugu OS into full accounts payable/general ledger.

## 18. Messaging, campaigns and promotions

Transactional order messaging is MVP and follows `14_NOTIFICATIONS_AND_MESSAGING.md`.

P1 campaigns require:

- explicit marketing consent/suppression
- deterministic customer segments
- approved/configured message templates
- draft/scheduled/sending/completed lifecycle
- merchant approval capability
- throttling/idempotency/retry
- delivery analytics where provider supports them

P2 may add coupons and a promotion engine. Ordinary MVP discounts must be implemented so historical orders snapshot the applied discount and future promotion logic can coexist.

## 19. Hardware and operational extensions

Priority authority is `10_FEATURE_PRIORITY_MATRIX.md`. In particular:

- camera barcode scanning: P1
- Bluetooth/USB barcode scanners: P1
- thermal/Bluetooth receipt printing: P1
- cash drawer: P2

MVP must still provide receipt share/reprint hooks without requiring specialized hardware.

## 20. Scope and completeness authority

`10_FEATURE_PRIORITY_MATRIX.md` is authoritative for MVP/P1/P2/Future/Non-goal classification. `20_REQUIREMENTS_TRACEABILITY.md` defines the specification-completeness gate. No feature is considered ready for autonomous implementation if its tenant boundary, permission, command/invariant, UX state, offline policy (when applicable), and acceptance tests are undefined.


## 21. Pricing, taxes, discounts and receipts

All monetary calculation behavior is canonical in `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`. MVP requires deterministic server-side totals, configurable zero/nonzero tax profiles without hardcoded legal rates, snapshotted tax/discount amounts, proportional order-discount allocation for returns/reporting, concurrency-safe human order numbers, and reproducible receipt view/share/reprint.


## 22. Sugu Business Desktop

Sugu OS includes an Electron desktop client as a required **P1 product surface**. It exposes the same Sugu Business back-office domains as mobile while optimizing for large screens, keyboard/scanner input, printing, dense tables, file imports/exports and desktop diagnostics.

Desktop requirements are canonical in `23_DESKTOP_BACK_OFFICE_ELECTRON.md` and `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md`.

Product rules:

- desktop is not a separate merchant account or database
- same user/membership/branch permissions apply
- same product, customer, order, payment, inventory, purchasing, expense and cash records
- same RPC/domain commands and state machines
- same report formulas
- same offline sale reconciliation policy
- desktop local SQLite is a cache/outbox, not canonical business storage
- printing/scanner/filesystem/updater access is isolated through secure Electron APIs
- desktop release begins after MVP under the P1 sequence unless the priority matrix is explicitly changed

Core desktop P1 feature parity:

- dashboard
- POS/manual sales and receipts
- WhatsApp/order inbox and fulfillment
- catalog/products/variants
- inventory/movements/adjustments/counts
- customers/receivables
- suppliers/purchases/receiving
- expenses/cash sessions
- reports/CSV export
- staff/settings/integration health
- offline POS + durable sync
- barcode scanner baseline
- receipt/thermal printing adapter
- native import/export file workflows
- signed/packageable application and safe update lifecycle

Desktop-only P2/Future hardware extensions are classified in `10_FEATURE_PRIORITY_MATRIX.md`.
---

## 23. Canonical repository architecture

Sugu OS is built as one **pnpm workspaces + Turborepo monorepo** containing Sugu Business Mobile, Sugu Business Desktop and the Sugu Commerce web application plus shared domain/contracts/tooling packages and the single Supabase backend directory.

Product requirements that appear on more than one client must not be implemented as separate competing business rules. Shared runtime-portable meaning belongs in canonical workspace packages; platform UX and native capabilities stay inside their application.

Required repository properties:

- `apps/sugu-business-mobile` — Expo/React Native back office
- `apps/sugu-business-desktop` — Electron back office
- `apps/sugu-commerce-web` — TanStack Start front office
- one root `supabase/` backend
- one root lockfile
- shared domain/contracts/authorization/types/sync/analytics packages
- independent application deployments despite shared source
- no application imports another application
- no cross-workspace business-rule duplication
- installed mobile/desktop compatibility considered for backend/RPC/schema evolution

`25_MONOREPO_ARCHITECTURE.md` is authoritative for the repository/package layout and supersedes any earlier wording that left monorepo vs separate repositories undecided.

## 24. Monetization foundation

Sugu OS must build monetization capability into the product foundation while keeping final commercial numbers configurable. `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md` is authoritative.

Product requirements:

- feature access is expressed through stable entitlements/limits, never client-side plan-name checks
- plan prices are versioned data, not hardcoded constants
- merchant subscriptions can be assigned manually for pilot merchants before billing-provider integration
- activated historical price versions support grandfathering
- downgrade never deletes merchant data; it blocks disallowed new operations or resource growth
- server-side commands enforce entitlements and usage limits
- all clients consume one client-safe resolved entitlement snapshot
- mobile/desktop cache a server-issued entitlement lease for documented offline operation
- subscription state includes trial/active/past-due/grace/suspended/cancelled/expired even before automatic billing
- platform subscription money remains separate from merchant customer-order/payment money
- exact XOF price points, trial duration, grace duration, public tier names/limits and billing provider remain configurable commercial decisions

MVP may use a manually assigned pilot plan with broad entitlements while the commercial pricing model is tuned. This must still exercise the real entitlement and subscription code paths; do not create a hidden unlimited bypass.

## Orange Money canonical provider decision

For Mali, **Orange Money API is Sugu's canonical first integrated digital-payment provider**. The core `payments` domain stays provider-neutral, while Orange-specific authentication, request/response mapping, status reconciliation and credentials live behind the server-only adapter defined in `29_ORANGE_MONEY_API_INTEGRATION.md`.

Product requirements:

- Sugu Commerce checkout supports Orange Money as the primary integrated mobile-money option.
- Initiating payment does not mark an order paid; only verified Orange provider evidence can succeed a canonical payment.
- French (`fr-ML`) UI covers awaiting-customer, processing, delayed confirmation, success, failure, cancellation/expiry and safe retry.
- Cash and manual mobile-money confirmation remain separate supported methods; manually confirmed mobile-money is never presented as API-verified Orange Money.
- Sugu Business may initiate integrated Orange Money only while online and only where the current Orange contract/API supports that application flow.
- Sugu subscription renewal is intended to use Orange Money for Mali, but subscription money remains separate from merchant customer-order payments.
- Automatic recurring Orange Money debit is not assumed; merchant-initiated renewal payment is the baseline until Orange explicitly supports/contracts recurring authorization.
- Production activation depends on Orange Mali merchant/KYA approval and an approved settlement model for Sugu merchants.
