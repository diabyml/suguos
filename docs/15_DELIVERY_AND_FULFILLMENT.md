# Delivery, Pickup and Fulfillment

Status: Canonical fulfillment policy

## 1. Fulfillment types

Canonical values:

- `in_store` — POS/manual immediate sale
- `pickup` — customer collects from branch
- `merchant_delivery` — merchant/staff-arranged delivery
- `third_party_delivery` — external delivery provider adapter, P1

Every order has one fulfillment type and one fulfillment branch. MVP does **not** split one order across branches.

## 2. Branch selection

MVP rules:

- POS uses actor/current branch.
- Public storefront defaults to merchant's configured online-order branch.
- If merchant exposes multiple pickup branches, customer may select one before submit.
- Merchant delivery order uses a single configured fulfillment branch.
- Server revalidates branch availability at checkout.

P1 may implement branch suggestion/nearest branch, but it must never silently reassign after customer confirmation if it changes pickup location, availability, price, or fee.

## 3. Fulfillment data

Order-level fields or linked snapshot must capture:

- `fulfillment_type`
- `fulfillment_branch_id`
- `fulfillment_status`
- `recipient_name`
- `recipient_phone`
- delivery address snapshot when applicable
- landmark/instructions
- delivery zone id/name snapshot where used
- delivery fee amount
- scheduled/desired time optional
- dispatched_at
- delivered_at/picked_up_at
- delivery provider reference optional

Customer address history may be stored separately, but the order must keep an immutable delivery snapshot.

## 4. Fulfillment status

Recommended fulfillment-specific state:

- `not_required` for in-store
- `awaiting_preparation`
- `ready`
- `awaiting_pickup`
- `out_for_delivery`
- `delivered`
- `picked_up`
- `failed_delivery`
- `cancelled`

Order status remains the commercial state machine. Fulfillment state adds logistics detail; do not create contradictory independent state transitions. Server commands update both consistently.

## 5. Pickup flow

1. Customer submits pickup order.
2. Merchant confirms; inventory reserved.
3. Merchant prepares.
4. Marks ready.
5. Customer receives ready message with branch/location/hours.
6. Staff completes pickup/fulfillment.
7. Reservation is consumed and stock movement created exactly once.

Optional pickup code can be P1 for verification.

## 6. Merchant delivery flow

MVP can remain operationally simple:

1. Customer provides address/landmark and phone.
2. Delivery fee is fixed or zone-derived according to merchant configuration.
3. Merchant confirms order.
4. Prepare -> ready.
5. Staff marks out for delivery.
6. Staff marks delivered/fulfilled.

No live courier GPS is required for MVP.

## 7. Delivery zones — P1 unless needed for launch merchant

A delivery zone can define:

- merchant/branch
- name
- active state
- fee
- minimum order optional
- estimated time text/range
- service description or polygon/radius in future

MVP may use merchant-configured flat delivery fee without geospatial zone automation. Do not pretend to validate an address geographically unless a real location service/polygon rule exists.

## 8. Delivery fee

Delivery fee is an order charge snapshot and contributes to amount due. Reporting should expose merchandise net sales separately from delivery fees where needed.

If fee changes during checkout revalidation, customer must confirm updated total.

## 9. Failed delivery

A failed delivery does not automatically mean commercial cancellation.

Record reason:

- customer unavailable
- invalid address
- refused
- delivery issue
- other

Merchant chooses reschedule, pickup conversion, or cancellation according to policy. Paid-order cancellation may require refund handling.

## 10. Third-party delivery adapter — P1

Integration runs server-side and maps external lifecycle into Sugu OS fulfillment state.

Store:

- provider
- external delivery id
- requested/quoted fee if used
- provider status
- safe tracking URL/token if allowed
- timestamps/errors

Provider webhook processing is idempotent. External provider cannot directly mutate order payment or inventory tables.

## 11. Address privacy

Delivery addresses are customer PII:

- tenant scoped
- limited staff visibility
- not included in analytics payloads unless required and minimized
- public status pages show only the customer's own order via opaque token
- retention/deletion policy applies where legally/product appropriate

## 12. Multi-branch future rule

No split fulfillment in MVP/P1 unless explicitly approved via ADR. If introduced later, model child fulfillments/shipments rather than overloading one branch field.

## 13. Acceptance tests

- pickup confirm -> reserve -> ready -> pickup consumes once
- cancellation releases reservation
- merchant-delivery fee included in order total
- delivery address snapshot survives customer profile edit
- branch-scoped staff cannot fulfill another branch order
- duplicate dispatch/deliver command is idempotent
- failed message/provider update does not corrupt fulfillment state
