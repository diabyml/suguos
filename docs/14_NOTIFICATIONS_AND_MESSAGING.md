# Notifications, WhatsApp Messaging and Campaigns

Status: Canonical messaging behavior

## 1. Separation of concerns

Sugu OS has three distinct communication classes:

1. **Transactional customer messages** — tied to an order/payment/fulfillment event.
2. **Merchant operational notifications** — push/in-app alerts to staff.
3. **Marketing/re-engagement campaigns** — promotional messages requiring explicit eligibility/consent and provider-policy compliance.

Never treat marketing consent as required for transactional order communication.

## 2. Transactional customer message events

MVP event intents:

- order received
- order confirmed
- order rejected/cancelled
- order preparing optional
- order ready for pickup
- order out for delivery where enabled
- order fulfilled
- payment received
- payment/refund status where relevant
- receipt/status link

The order transaction commits first. Messaging is queued after/with durable event publication and retries independently.

## 3. Message job model

A message delivery job should track:

- merchant
- customer/conversation
- provider/channel
- intent/template key
- business entity id
- idempotency/dedupe key
- rendered parameters or safe snapshot
- status: queued/sending/sent/delivered/read/failed/cancelled where provider supports it
- provider message id
- attempt count
- last error code/safe message
- next attempt time
- timestamps

Provider payloads containing secrets/raw PII should not be replicated into general client-readable tables.

## 4. Merchant push notifications

MVP push intents:

- new WhatsApp order
- order cancellation/request requiring action
- low-stock alert batch
- sync failure requiring merchant action
- cash-session issue optional

Push payloads contain minimal identifiers and deep-link target. The app fetches authoritative content after open.

Notification preference levels:

- per merchant membership
- per device token
- category opt-in/out for noncritical alerts

Security-relevant notices cannot be silently disabled when product policy requires them.

## 5. In-app notifications/activity

Use durable business entities/activity feed for important operational history rather than relying solely on ephemeral push delivery.

## 6. Campaign feature — P1

Campaign lifecycle:

- `draft`
- `scheduled`
- `preparing`
- `sending`
- `completed`
- `cancelled`
- `failed`

Campaign contains:

- merchant
- name
- template/creative
- segment definition snapshot
- scheduled time/timezone
- recipient count estimate
- send rules/throttle configuration
- created/approved/sent actors

## 7. Segments — P1

Supported deterministic segment rules may include:

- customer tags
- purchased product/category
- last purchase before/after date
- inactive for N days
- lifetime spend range
- order count range
- outstanding balance (for service/reminder campaigns; promotional use must respect policy)
- explicit marketing opt-in

Segment evaluation must always apply suppression/consent rules at send time, not only when draft count is previewed.

## 8. Marketing consent and suppression

Store at minimum:

- marketing opt-in boolean/state
- source
- timestamp
- optional proof/reference
- opt-out timestamp/reason

Maintain merchant-local suppression plus provider-level invalid/blocked state where available.

Never send marketing to:

- opted-out customer
- customer without required consent
- blocked/invalid destination according to provider integration
- merchant/system suppression list

## 9. Campaign templates

Template metadata should include:

- provider template id/name
- locale
- category/type
- approval/status when provider exposes it
- parameter schema
- active/archive state

Do not hardcode provider template IDs in application code.

## 10. Campaign safety

- sending requires `campaign.send`
- show final recipient estimate before send
- scheduling/sending is idempotent
- enforce rate limits/backpressure
- provide cancellation before unsent jobs execute
- maintain audit trail
- do not retry permanent opt-out/invalid-recipient failures

## 11. Automated triggers — P1

Allowed rule-driven triggers:

- abandoned cart after merchant-configured delay
- back in stock
- new product/category campaign
- order follow-up
- receivable reminder

Automation must have:

- explicit merchant enablement
- cooldown/dedupe
- consent eligibility
- stop condition
- auditability

No AI system may autonomously send promotional messages outside merchant-approved rules/templates.

## 12. Delivery analytics

Where provider supports it, record:

- queued
- accepted/sent
- delivered
- read
- failed
- replied/conversion attribution where deterministic

Do not equate provider delivery with customer purchase intent.

## 13. Acceptance criteria

MVP messaging is complete when transactional messages are durable, retryable, idempotent, observable, and do not affect order transaction correctness.

P1 campaigns are complete when consent/suppression, segmentation, send approval, throttling, provider status, and audit tests all pass.

## Orange Money transactional notifications

Payment lifecycle may emit Sugu-owned transactional notifications only from canonical payment state changes, not merely from checkout redirects:

- payment confirmed
- payment failed/expired
- confirmation delayed/action required where useful
- refund completed/manual refund action required

Do not send “payment received” until Orange evidence has been reconciled to a successful canonical payment. Provider-required wording/branding follows the active Orange agreement. See `29_ORANGE_MONEY_API_INTEGRATION.md`.
