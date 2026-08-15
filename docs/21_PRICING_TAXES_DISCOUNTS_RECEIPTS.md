# Pricing, Taxes, Discounts, Totals and Receipts

Status: Canonical monetary calculation policy

## 1. Principle

All order totals are calculated and validated server-side using integer money and deterministic rounding. Clients may show previews, but the committed order values returned by the server are authoritative.

Do not hardcode Mali tax rates into application code. Tax configuration is merchant/product policy and may change; legal/accounting advice is outside the product specification.

## 2. Base item arithmetic

For each order item:

`gross_line_amount = unit_price * quantity`

Because quantity may be decimal, implementation must use exact decimal/integer arithmetic, never binary floating point.

Then:

`net_before_tax = gross_line_amount - line_discount_allocated`

Tax is calculated according to the item's snapshotted tax profile and merchant price mode.

Final:

`line_total = net_before_tax + tax_amount` for tax-exclusive pricing.

For tax-inclusive pricing, tax is extracted from the inclusive net amount and `line_total` remains the inclusive amount after discounts.

## 3. Tax configuration

MVP supports a simple merchant tax configuration even if many pilot merchants use zero tax.

Recommended `tax_profiles`:

- merchant id
- name
- integer rate representation, preferably basis points or numerator/denominator
- active
- optional code/label for receipt

Product/variant may reference a tax profile or merchant default.

Merchant setting:

- `prices_include_tax boolean`

Order items snapshot:

- tax profile/code/name where needed
- tax rate integer representation
- calculated tax amount

Historical orders never recalculate when a tax profile changes.

## 4. Rounding

Canonical rounding policy:

- calculate at line level using exact decimal arithmetic
- round positive monetary magnitudes to the currency minor unit using **ROUND_HALF_UP**
- for negative adjustments, round the positive magnitude first, then apply the sign
- allocate order-level rounding remainders deterministically as defined below
- use the same policy in server SQL and client preview helpers
- server result wins if a client preview differs

For XOF presentation, do not display fake decimal cents. Persistence still follows the integer-money convention.

Any later multi-currency support must define currency exponent per ISO/provider contract and is not MVP scope.

## 5. Discounts

MVP discount inputs may be:

- fixed amount
- percentage

Scope:

- line discount
- order discount

Permissions and approval thresholds follow `11_PERMISSIONS_MATRIX.md`.

Rules:

- discount cannot make a line/order merchandise amount negative
- percentage bounds validated server-side
- cashier/sales limits enforced server-side
- discount reason may be mandatory above merchant threshold
- committed order snapshots store actual discount amounts, not only a percentage rule

## 6. Order-level discount allocation

An order-level discount must be allocated across eligible item lines deterministically so returns and product/category reporting can recover each item's actual net sale value.

Recommended allocation:

1. calculate each eligible line's pre-order-discount net basis
2. allocate proportionally
3. round per line
4. assign any rounding remainder deterministically to the largest eligible line, tie-broken by stable item id/order position

Store allocated discount on each item or in immutable adjustment-allocation rows. The sum of allocations must exactly equal the order discount.

## 7. Charges

Non-merchandise charges such as delivery fee are explicit order charges and are not hidden in product price.

MVP order total formula conceptually:

`merchandise_total + tax + delivery_fee + other_allowed_charges - discounts`

The physical schema may store normalized adjustments, but every component must be reconstructable and snapshotted.

P2 promotion engine should create explicit adjustments/allocations rather than rewriting base unit prices.

## 8. Price changes between cart and checkout

Public carts may contain a price snapshot for display. Before order creation the server reloads canonical price and promotion/tax policy.

If final payable amount increases or materially changes, return `PRICE_CHANGED`/reconciliation payload and require customer review. Never silently submit at a higher total.

A lower price may be automatically applied only if product policy chooses that behavior consistently; preferred UX is to show updated savings while allowing submission.

## 9. Cost snapshots

Order item `unit_cost_snapshot` is captured when the sale is committed/fulfilled according to the chosen MVP costing policy. Changing current product cost later must not rewrite historical gross-profit estimates.

If cost is unknown, snapshot remains null and report coverage rules in `13_REPORTING_METRICS.md` apply.

## 10. Human order and receipt numbering

Human order numbers are generated server-side within a documented scope such as merchant or branch. They must be unique in that scope and safe for customer support.

Recommended display format may include a prefix/date/sequence, but exact format is configurable/implementation-specific and must not be used as an authorization secret.

Concurrent order creation must not produce duplicate human numbers.

Returns/refunds may have separate human references.

## 11. Receipt content

MVP receipt should render from immutable order/payment snapshots and include as applicable:

- merchant/store name
- branch/location/contact
- human order/receipt reference
- date/time in merchant timezone
- cashier/staff display name where merchant policy permits
- customer name/phone only when appropriate
- item names/variants
- quantities/unit prices
- discounts
- tax summary when configured
- delivery fee/charges
- total
- payment methods/amounts
- outstanding balance
- return/refund references when rendering revised transaction history
- thank-you/footer/settings

Receipt display/share must not expose internal IDs, notes, cost, margin, audit metadata or integration secrets.

## 12. Receipt persistence/reprint

The receipt is a deterministic projection of immutable transactional snapshots plus merchant presentation settings.

MVP may render on demand instead of storing a permanent PDF. Reprint/re-share must reproduce transaction facts even if current product names/prices change.

If merchant branding/contact settings change, product decision may use current branding while transaction facts remain historical; do not mutate the order.

## 13. Refund arithmetic

Maximum refundable monetary amount is based on successful payments minus successful prior refunds, subject to return/order policy.

A merchandise return's valuation uses the original item's net allocated sale amount, not current price.

If an order-level discount existed, partial-return refund calculation uses the stored line allocation from section 6.

Delivery fee refundability is a separate explicit policy; default is merchant-authorized decision, not automatic merchandise-return behavior.

## 14. Offline sale calculation

Mobile may calculate a preview offline from cached price/tax/settings. The outbox command includes snapshots/expected values. On sync, server validates against conflict policy.

For MVP offline POS, the server **honors the locally captured authorized price/tax/discount snapshot for an already completed offline sale**. A price change that occurred while the device was disconnected does not reject or reprice the real-world sale after the fact. This behavior is limited to durable commands created by the offline POS flow and follows the security/reconciliation rules in `06_OFFLINE_SYNC_AND_EVENTS.md`.

Stock idempotency and ledger invariants remain mandatory. If concurrency causes an offline accepted sale to oversell, the sale is accepted and an inventory reconciliation incident is raised as specified in the offline document.

## 15. Acceptance tests

Create exact tests for:

- integer quantity, no tax/discount
- fractional quantity item
- fixed line discount
- percentage line discount
- proportional order discount with rounding remainder
- tax-exclusive calculation
- tax-inclusive calculation
- delivery fee
- price change at checkout
- partial return after order discount
- multiple payments and outstanding balance
- receipt re-render after product rename/price change
- concurrent order-number generation
