# Reporting and Metric Definitions

Status: Canonical analytics semantics

## 1. Principle

Reports must be reproducible from transactional truth. A chart is not allowed to redefine a business metric differently from another screen.

All period reports use merchant timezone boundaries, default `Africa/Bamako`, converted to UTC for database querying.

Cancelled draft/pending orders do not count as sales unless a metric explicitly says submitted orders.

## 2. Core sales metrics

### Gross sales

Sum of fulfilled order item gross amounts before order/line discounts and before returns, for the selected period according to fulfillment/completion timestamp.

### Discounts

Sum of finalized line/order discounts allocated to fulfilled item lines.

### Net sales before returns

`gross sales - discounts`

Tax is reported separately when enabled unless product decision explicitly defines tax-inclusive display.

### Returns

Value of accepted returned merchandise using original net sale allocation, not current product price.

### Net sales

`net sales before returns - returned net sale value`

Refund cash flow is not the same metric as returns because refunds can happen at a different time and can include non-merchandise adjustments.

### Order count

Count canonical fulfilled orders, not payments and not message/cart events.

### Average order value

`net sales / fulfilled order count`

Handle zero denominator as no data, not zero-performance inference.

## 3. Channel metrics

Canonical channels:

- `pos`
- `manual`
- `whatsapp`
- future channels require enum/domain update

Sales by channel uses the order's originating channel and does not change if staff later edits/fulfills it in another surface.

## 4. Gross profit estimate

For each fulfilled item with captured unit cost snapshot:

`item net sale - item COGS`

Total gross profit estimate excludes lines without reliable cost. Report:

- estimated gross profit amount
- gross margin percentage over cost-covered sales only
- percentage of net sales with cost coverage

Never present a precise profit metric while silently treating missing cost as zero.

## 5. Inventory metrics

### On hand

Canonical `inventory_levels.on_hand` or verified ledger-derived equivalent.

### Reserved

Sum/current maintained value of active reservations.

### Available

`on_hand - reserved`

### Stock value estimate

`on_hand * selected unit cost basis` summed across tracked variants.

MVP cost basis: current/default variant cost. Label as estimate. A future weighted-average/FIFO policy requires ADR and migration plan.

### Low stock

Tracked active variant where available quantity <= effective low-stock threshold.

### Stockout

Tracked active/published variant where available quantity <= 0 and backorder is not enabled.

## 6. Product performance

### Units sold

Sum fulfilled quantity less accepted returned quantity for period policy.

### Revenue by product/category

Net sales allocated to item snapshots/category attribution. Historical category changes must not rewrite historical item attribution if category snapshot is introduced; otherwise document current-category limitation.

### Fast/slow moving

MVP ranking uses units sold and net sales over selected period. Do not label something "dead stock" without an explicit time threshold.

P1 inventory aging can define days since last sale/receipt.

## 7. Payment metrics

### Collected amount

Successful/recorded payment amount minus successful refunds in selected payment-date period.

### Payment mix

Collected gross payment amount grouped by method/provider.

### Outstanding receivables

Sum unpaid order balances/customer receivable allocations as of report time.

### Overdue receivables

P1: outstanding amounts whose due date is before report cutoff.

Do not confuse customer receivables with payment-provider settlement receivables.

## 8. Expense and cash metrics

### Expenses

Sum active/non-reversed expense amounts by expense date and category.

### Expected closing cash

`opening cash + accepted cash inflows - accepted cash outflows`

### Cash variance

`actual counted cash - expected closing cash`

Keep sign convention consistent everywhere.

## 9. Purchasing metrics

MVP:

- purchase orders created
- units ordered/received
- purchase receipt cost
- supplier count

P1:

- supplier balance
- supplier payments
- overdue supplier payables

Purchase receipt value is not an operating expense metric unless accounting policy later says so.

## 10. WhatsApp/front-office funnel

Funnel entities/events:

1. storefront/conversation entry
2. product/catalog engagement
3. cart created
4. checkout started
5. order submitted
6. order confirmed
7. order paid
8. order fulfilled
9. order cancelled

### Submitted-to-confirmed conversion

`confirmed WhatsApp orders / submitted WhatsApp orders`

### Confirmed-to-fulfilled conversion

`fulfilled WhatsApp orders / confirmed WhatsApp orders`

### Cancellation rate

`cancelled submitted WhatsApp orders / submitted WhatsApp orders`

Metrics must deduplicate by canonical order, not raw webhook/message count.

## 11. Customer metrics

- unique purchasing customers
- repeat customers
- lifetime spend
- lifetime order count
- last purchase date
- outstanding balance

P2 retention/cohort metrics require stable customer identity and explicit definition before implementation.

## 12. Dashboard time semantics

"Today" means merchant-local calendar day.

Dashboard may show near-real-time provisional values, but report drill-down must reconcile to canonical transactional queries. Pending offline sales not yet accepted by server may be shown in a clearly separate "pending sync" amount; never silently mix them into server totals.

## 13. CSV exports

Every export includes:

- merchant identifier/name in metadata or filename
- report type
- timezone
- date range
- generation timestamp
- stable column names/version where integration use is expected

Sensitive exports require capability checks and audit logging.

## 14. Report acceptance tests

For each MVP metric, create fixtures containing:

- POS + WhatsApp order
- partial payment
- full payment
- cancellation
- partial return/refund
- expense
- missing product cost
- cross-day boundary near midnight merchant-local time

Expected report totals must be asserted exactly.
