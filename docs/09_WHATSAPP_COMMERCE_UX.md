# Sugu Commerce — Customer and WhatsApp Front-Office UX

Status: Canonical product specification
Audience: web/front-office agents, backend agents, QA

## 1. Purpose

This document specifies the complete customer-facing commerce experience that sits in front of the shared Sugu OS backend. It complements `05_WHATSAPP_FRONT_OFFICE_INTEGRATION.md`, which defines integration boundaries and webhook behavior.

The front office must never create a second catalog, inventory truth, customer truth, order truth, or payment truth.

## 2. Primary surfaces

1. Public merchant storefront/link.
2. Product/catalog pages.
3. Cart and checkout.
4. Customer order-status page.
5. WhatsApp conversation entry points and deep links.
6. Merchant web conversation/order console where enabled.
7. Campaign/template management where entitlement allows it.

Customer authentication is not required for MVP. Order lookup uses an opaque, revocable public token or a secure link sent to the customer; never expose sequential internal IDs.

## 3. Public merchant storefront

Required merchant presentation:

- merchant display name
- logo/avatar
- optional cover/banner
- short description
- business phone/WhatsApp CTA
- opening hours and temporary closed state
- primary branch/location text
- fulfillment modes available: pickup and/or delivery
- catalog categories
- featured products where configured
- search
- language-aware copy
- shareable storefront URL

Rules:

- unpublished/archived products never appear.
- unpublished variants never appear.
- price shown is canonical current sell price for the selected branch/channel.
- availability is derived from the shared inventory availability projection.
- storefront must degrade gracefully when live availability cannot be fetched: do not claim "in stock" from stale data if the staleness threshold is exceeded.

## 4. Catalog browsing

### Product card

Show:

- primary image
- product name
- price
- compare-at price only when valid and higher than selling price
- availability state
- short variant summary when needed
- promotion badge when an active promotion applies

### Product detail

Required:

- image gallery
- product name and description
- category/tags where useful
- selectable variants such as size/color
- price for selected variant
- availability for selected variant
- quantity selector
- add-to-cart action
- share product action
- WhatsApp "ask about this product" action

Out-of-stock behavior:

- disable add-to-cart for unavailable tracked variants unless merchant explicitly allows backorder.
- optionally show "notify me when available" only when messaging consent and feature entitlement exist.

## 5. Search and discovery

MVP:

- product-name search
- SKU/barcode not exposed as primary customer search behavior, but may match
- category filter
- available-only filter optional

P1:

- tags/attributes filters
- promoted/featured collections
- recommendations based on simple merchant-configured rules, not opaque AI

## 6. Cart

Cart must support:

- add variant
- remove item
- quantity changes
- line subtotal
- order subtotal
- promotion/discount summary
- fulfillment fee estimate where known
- grand total estimate
- persistence across page refresh on the same device
- cart expiry policy

Server revalidation is mandatory before order creation.

At checkout, the server must revalidate:

- product still active/published
- variant still sellable
- price
- applicable promotion
- stock/availability policy
- merchant/branch accepts orders
- fulfillment method

If cart data changed, customer must see a clear reconciliation message before final submission. Never silently submit at a higher price.

## 7. Customer identity and checkout

MVP checkout fields:

- customer name
- phone number
- fulfillment method
- pickup branch when multiple pickup branches are offered
- delivery address/landmark when delivery selected
- optional customer note
- payment method selection when merchant exposes choices
- marketing opt-in separate from transactional messaging consent

Phone number should be normalized to E.164 where possible. Invalid/ambiguous numbers require correction; never guess silently.

## 8. Fulfillment selection

The front office consumes the rules in `15_DELIVERY_AND_FULFILLMENT.md`.

Supported order fulfillment types:

- `pickup`
- `merchant_delivery`
- `third_party_delivery` (P1 adapter)
- `in_store` is back-office only and not normally chosen in public checkout

An order belongs to exactly one fulfillment branch in MVP. No split fulfillment across branches.

## 9. Payment UX

Merchant payment-method configuration comes from canonical `merchant_payment_methods`. Checkout shows only active methods available to the front office for the selected merchant/branch. Do not hardcode provider choices in the UI.

MVP payment experiences:

### Pay later / cash

- show merchant-approved instructions
- order can be submitted unpaid when policy allows

### Manual mobile-money confirmation

- show configured provider/instructions
- customer may provide transaction reference where merchant workflow requires it
- payment remains pending/unverified until merchant/server verification records it

### Integrated provider payment

P1/provider adapter:

- initiate through trusted server/Edge Function
- show pending state
- reconcile from verified provider callback/poll result
- never mark paid from client success UI alone

Payment provider integration is adapter-specific. Core order/payment tables stay provider-neutral. **Orange Money is the canonical first integrated provider for Mali**; checkout/payment-state UX follows `29_ORANGE_MONEY_API_INTEGRATION.md`. The customer must see clear French states for awaiting Orange Money action, processing, delayed confirmation, success, failure/expiry and safe retry. Client return navigation never marks the order paid.

## 10. Order submission

Submission must be idempotent.

Expected sequence:

1. Client obtains/creates stable idempotency key.
2. Server validates merchant, branch, cart, prices, fulfillment and customer payload.
3. Server creates canonical order and immutable item snapshots.
4. Server creates reservation immediately only if merchant policy uses reservation at submission; default Sugu OS policy reserves at merchant confirmation for WhatsApp orders.
5. Server returns public order reference and status token.
6. Transactional acknowledgement is queued.

Double-click, browser retry, network retry, and webhook retry must not create duplicate orders.

## 11. Customer order-status page

Customer-visible statuses should be simpler than internal state where possible:

- Order received
- Confirmed
- Preparing
- Ready for pickup / Out for delivery
- Completed
- Cancelled

Show:

- public order number
- merchant name
- order items and totals
- payment state
- fulfillment mode
- pickup branch or delivery summary
- status timeline
- merchant contact/WhatsApp action

Never expose internal notes, staff IDs, fraud/risk metadata, provider secrets, or audit records.

## 12. Cancellation from customer side

MVP:

- customer can request cancellation through WhatsApp/contact action.
- direct self-service cancellation may be enabled only while order is `pending_confirmation`.
- after confirmation, merchant policy determines whether self-service request is allowed.

Cancellation must use the shared server command and release reservations transactionally.

## 13. Customer messages and deep links

Transactional messages may include secure links for:

- order status
- receipt
- payment instructions
- pickup details

Links must be opaque and revocable/rotatable when feasible. Do not put customer PII in URL query parameters.

## 14. Merchant web console

When the front-office web app includes merchant-authenticated screens, provide:

- conversation list
- conversation detail
- linked customer
- linked cart/order
- quick product share
- order action shortcuts using canonical commands
- template send action where provider rules allow
- integration delivery/error state

The web console does not get privileged bypass around RLS. Elevated integration operations run server-side.

## 15. Empty/error/degraded states

Required states:

- merchant store unavailable
- merchant temporarily closed
- empty catalog
- no search results
- product unavailable
- cart item changed
- checkout validation failed
- payment pending
- order creation retry-safe error
- provider messaging unavailable while order remains valid

Customer messaging integration failure must never roll back a successfully committed order.

## 16. Accessibility and low-bandwidth requirements

- responsive mobile-first layout
- semantic HTML and keyboard support
- critical state not color-only
- compressed responsive images
- lazy-load noncritical media
- minimal JavaScript for public catalog where practical
- preserve cart through transient connectivity
- complete `fr-ML` launch copy through `@sugu/i18n`; `bm-ML` is P1 with customer language selection and human-reviewed translations; follow `26_BRAND_AND_LOCALIZATION.md`
- XOF formatting without fake decimal cents in UI unless explicitly required by provider contract

## 17. Analytics events

Canonical events:

- `storefront_viewed`
- `catalog_searched`
- `product_viewed`
- `product_shared`
- `cart_created`
- `cart_item_added`
- `checkout_started`
- `order_submitted`
- `order_confirmed`
- `payment_recorded`
- `order_fulfilled`
- `order_cancelled`

Analytics events are derived/supporting telemetry; they never replace transactional truth.

## 18. MVP acceptance criteria

The front office is MVP-complete when:

1. A merchant-published product appears with canonical price and availability.
2. A customer can select variants, build a cart and submit an order without an account.
3. Checkout supports pickup and the configured delivery flow.
4. Duplicate submit/retry creates one order.
5. Merchant mobile receives the same order record.
6. Merchant status changes appear on the customer status surface.
7. Cancellation releases any reservation exactly once.
8. Payment state is shared with the back office.
9. Messaging failures are visible/retryable without corrupting order state.
10. Cross-merchant access/public-token enumeration tests pass.
