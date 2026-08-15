# Sugu Commerce — WhatsApp Integration

---

## Monorepo ownership

The customer-facing application lives at `apps/sugu-commerce-web`; secret-bearing WhatsApp/provider handlers remain under the canonical `supabase/functions` integration boundary. The web app consumes shared portable contracts through workspace packages and must not import mobile or Electron application source. See `25_MONOREPO_ARCHITECTURE.md`.

## 1. Principle

Sugu Commerce is the customer-facing storefront, WhatsApp-assisted acquisition and order-capture surface. It must not maintain a second authoritative catalog, stock ledger, customer database or order ledger.

If the previous standalone WhatsApp Commerce/Sugu Commerce implementation duplicated these domains, migration work should converge them into the Sugu OS shared schema before adding more features.

---

## 2. Integration boundaries

### Front office may create/update

- customer identity/contact details from lawful interaction
- conversation/message records
- carts
- WhatsApp-channel orders
- customer-visible notes/context fields
- external provider IDs/statuses

### Front office reads

- published catalog
- current public prices
- coarse availability
- order status
- payment state needed for customer messaging
- merchant public profile

### Front office must not directly author

- stock on hand
- inventory reserved total
- arbitrary order state transitions
- payment success for external provider without verified webhook/server confirmation
- staff roles
- cash/expense/purchase records

---

## 3. WhatsApp account mapping

Each inbound webhook must map provider account/phone identifiers to exactly one merchant connection before processing business content.

Failure to map must:

- not create tenantless business rows
- be logged as integration error
- remain retryable after configuration fix where possible

Never trust a `merchant_id` supplied by an external webhook payload.

---

## 4. Webhook ingestion sequence

1. Edge Function receives webhook.
2. Verify provider signature/challenge according to current provider contract.
3. Parse minimal metadata.
4. Derive merchant from trusted integration mapping.
5. Insert `webhook_events` idempotently.
6. If duplicate, return success without re-running effects.
7. Normalize customer/conversation/message.
8. Produce domain/integration event if business action is needed.
9. Respond quickly; slow follow-up work should be queued.
10. Worker/job performs outbound messages or additional external calls with retry policy.

Raw webhook payload retention should be minimized and governed by privacy/debug requirements.

---

## 5. Catalog projection

Customer-facing catalog uses a projection of shared product data:

Included:

- name
- description
- public images
- variant labels
- public price
- availability state
- merchant-provided merchandising fields

Excluded:

- cost
- supplier
- internal stock count detail unless explicitly configured
- internal notes
- margin
- staff/audit fields

Availability should be derived from the selected fulfillment branch or merchant-defined branch selection rule.

---

## 6. Cart behavior

Cart does not reserve inventory by default.

On checkout/order submission:

- validate variant active/published
- validate current price policy
- validate requested quantity
- create order in `pending_confirmation` for WhatsApp channel
- snapshot line prices/names
- do not decrement physical stock yet

If business later needs temporary checkout reservations, introduce explicit short-lived reservation policy via ADR; do not overload order-confirmation reservations silently.

---

## 7. Order confirmation

Merchant confirmation command must atomically:

1. Validate current order state.
2. Validate actor permission.
3. Validate available inventory for tracked variants.
4. Create/activate reservations.
5. Increment reserved totals.
6. Move order to `confirmed`.
7. Append status history.
8. Emit `order.confirmed` domain event.
9. Queue customer notification job.

If insufficient stock, return a typed conflict with affected line(s). Mobile UI should offer adjustment/rejection/edit flow rather than silently oversell.

---

## 8. Fulfillment

Fulfillment command atomically:

1. Validate state.
2. Convert each reservation to consumed/released as appropriate.
3. Decrease `on_hand` with stock movement(s).
4. Decrease `reserved`.
5. Mark order fulfilled.
6. Store COGS snapshot/movement cost according to costing policy.
7. Emit `order.fulfilled`.
8. Queue customer status/receipt notification.

This is the point at which a confirmed WhatsApp order normally becomes a completed sale for sales reporting unless the business explicitly chooses another revenue-recognition event. Pick one definition and keep it consistent.

---

## 9. Cancellation

Cancellation command:

- checks legal state and permission
- releases active reservations
- does not create stock movement if on-hand was never deducted
- records reason
- emits event
- queues customer notification

If cancellation happens after fulfillment, use return/refund workflows rather than reopening historical state.

---

## 10. Payments

Provider-independent payment model first. **Orange Money is the canonical first provider for Mali**, implemented according to `29_ORANGE_MONEY_API_INTEGRATION.md`.

Interfaces:

```ts
type PaymentMethod = 'cash' | 'mobile_money' | 'bank_transfer' | 'card' | 'other'

type PaymentProviderAdapter = {
  createPaymentIntent?(input: CreatePaymentInput): Promise<CreatePaymentResult>
  verifyWebhook?(request: Request): Promise<VerifiedPaymentEvent>
  refund?(input: RefundInput): Promise<RefundResult>
}
```

Do not make the order model depend on one mobile-money provider.

For Orange Money, initiation creates a provider attempt only. Customer completion/return navigation is not proof of payment; verified provider reconciliation must succeed before the canonical `payments` row/state credits the order. Orange credentials and OAuth tokens remain server-only.

Manual payment recording by staff and verified provider payment events must both converge on the same `payments` table and balance calculation, while `source: manual | provider_api` preserves provenance.

---

## 11. Customer identity

Preferred matching order:

1. Merchant + provider-specific WhatsApp user id
2. Merchant + normalized phone
3. New customer

Potential matches should not merge automatically when identifiers conflict.

Conversation identity and customer identity are related but not identical; a conversation can reopen or provider identifiers can evolve.

---

## 12. Outbound messages

Outbound messages are jobs with idempotency/retry state.

Business event examples:

- order received
- order confirmed
- order rejected/cancelled
- order ready
- order fulfilled
- payment received
- receipt available

Template selection and provider policy must remain in front-office integration code, not embedded in inventory/order SQL.

---

## 13. Merchant mobile visibility into conversation

Back office should show enough context to process order efficiently:

- customer name/phone
- last relevant messages or summarized context
- link/deep link to front-office conversation screen if merchant has web access

Do not download full conversation history into mobile SQLite by default.

---

## 14. Analytics funnel

Track events with stable definitions:

- conversation started
- catalog viewed/clicked where measurable
- cart created
- checkout/order submitted
- order confirmed
- order paid
- order fulfilled
- order cancelled

Do not infer “conversion” from message count. Funnel events must map to business entities.

---

## 15. Migration from previously separate systems

If both earlier products already have data:

1. Inventory every duplicated entity/table.
2. Choose canonical IDs/domain tables.
3. Build mapping tables for legacy IDs.
4. Backfill merchants first.
5. Backfill catalog/variants.
6. Backfill customers with cautious dedupe.
7. Backfill orders/payments preserving original external references.
8. Reconstruct stock ledger carefully; if impossible, establish verified opening balance and preserve legacy snapshot metadata.
9. Switch front office reads/writes to shared schema.
10. Disable legacy writes.
11. Monitor reconciliation metrics.
12. Remove legacy tables only after retention window and backup.

Never perform a destructive “merge by phone/name” without a migration report.


## 16. Complete customer UX authority

The customer-facing storefront, product, cart, checkout, status-page and merchant-web UX is specified in `09_WHATSAPP_COMMERCE_UX.md`. This integration document does not replace that UX specification.

## 17. Fulfillment integration

Pickup and delivery behavior must use `15_DELIVERY_AND_FULFILLMENT.md`. Front office passes fulfillment intent into the canonical order command; it must not maintain a separate delivery-order table as the commercial truth.

Order notifications must distinguish at minimum:

- ready for pickup
- out for delivery
- delivered/fulfilled

Delivery provider adapters, when implemented, are integration jobs/webhooks with idempotency and cannot directly author inventory/payment truth.

## 18. Marketing/campaign integration

P1 campaigns follow `14_NOTIFICATIONS_AND_MESSAGING.md`. Marketing opt-in/suppression is tenant-scoped customer state and is re-evaluated when a message job is prepared. Provider templates and delivery statuses are integration metadata, not order state.

## 19. Public security boundary

Anonymous storefront/catalog access uses safe public projections/functions only. Customer order-status links use opaque tokens. Do not expose broad authenticated merchant tables or sequential IDs to public clients.


## 20. Merchant WhatsApp connection lifecycle

MVP settings must support:

- show disconnected/connecting/active/degraded/error state
- start provider-supported connection/auth flow through trusted server boundary
- verify account mapping before marking active
- show safe integration health and last-error summary
- reconnect/re-authorize when credentials expire or provider requires it
- disconnect/disable without deleting historical Sugu OS orders/conversations

Only authorized merchant roles can change the connection. Provider tokens/secrets are never returned to browser/mobile code. Webhook verification and account identity must prevent events for one provider account from being attributed to another merchant.
