# 29 — Orange Money API Integration

Status: **Canonical**  
Scope: Mali (`ML`)  
Provider code: `orange_money`  
Primary product: Orange Money Web Payment / M Payment  
Architecture principle: **Orange Money is Sugu's first concrete integrated payment provider, but the core payment domain remains provider-neutral.**

---

## 1. Decision

Sugu will integrate **Orange Money** as the canonical first digital-payment provider for Mali.

Two logically separate use cases may use the same provider adapter:

1. **Merchant commerce payments** — a boutique customer pays an order in Sugu Commerce or an eligible Sugu Business flow.
2. **Sugu subscription payments** — a merchant pays Sugu's own SaaS invoice/subscription renewal.

These money domains MUST remain separate in data, reporting, permissions, refunds, reconciliation and audit history.

The existence of an Orange Money adapter does not permit Orange-specific fields or provider status strings to leak into generic order, inventory or subscription domain logic.

---

## 2. Verified Orange constraints

At documentation revision time, Orange's official developer material states that:

- Orange Money Web Payment / M Payment supports payments from websites and mobile applications.
- The service is available in Mali.
- Access is for approved Orange Money merchants and merchants must satisfy local Orange/KYA requirements.
- Customers need an active Orange Money account.
- The documented customer payment journey includes generation of a temporary password / OTP through Orange Money USSD and entry of that temporary password during payment.
- Orange Developer applications expose a Client ID and Client Secret and Orange's general API authentication uses OAuth 2.0 client credentials to obtain a bearer access token.
- Commercial fees and production onboarding details must be confirmed with the local Orange operator.

Canonical official references to verify again before implementation:

- Orange Developer — Orange Money Web Payment / M Payment 1.0
- Orange Developer — Orange Money Web Payment / M Payment FAQs
- Orange Developer — How to start with Orange Developer

**Mandatory implementation rule:** endpoint paths, request fields, callback behavior, signatures, provider status values and production credentials MUST be re-verified from the current Orange official API reference/merchant onboarding material at implementation time. Do not copy undocumented legacy Orange Money examples from blogs or old repositories.

---

## 3. Merchant/commercial onboarding dependency

Live Orange Money acceptance is not only a coding task.

Before production activation, Sugu must establish the commercial model approved by Orange Mali. Supported Sugu architecture must allow either model without changing the order/payment domain:

### Model A — merchant-owned Orange Money connection

Each boutique is an approved Orange Money merchant and connects its merchant-specific Orange configuration to Sugu.

### Model B — Sugu/platform-managed commercial integration

Sugu operates under a commercial/integration arrangement approved by Orange that explicitly permits the required merchant/submerchant settlement model.

The coding agent MUST NOT assume that one Sugu merchant credential is legally or technically allowed to collect funds on behalf of arbitrary boutiques. Production settlement behavior must match the signed Orange agreement.

Until that agreement is known, build the connection/configuration model so merchant-level and platform-managed credentials can both be represented behind a server-only adapter.

---

## 4. Architecture

```text
Customer / Merchant
       |
       v
Sugu client (web/mobile/desktop)
       |
       | create payment request
       v
Trusted Sugu server boundary
(Supabase Edge Function / server route)
       |
       v
@sugu/payment-core contracts
       |
       v
OrangeMoneyAdapter (server only)
       |
       v
Orange Developer / Orange Money API
       |
       +----> customer OTP/payment journey
       |
       +----> provider result/status/callback if available
       |
       v
Sugu reconciliation command
       |
       +----> commerce `payments`
       |      OR
       +----> Sugu billing payment records
```

No mobile, browser or Electron renderer may call Orange Money with privileged credentials directly.

---

## 5. Monorepo placement

Add a provider-neutral package:

```text
packages/payment-core/
  src/
    types.ts
    capabilities.ts
    errors.ts
    normalize.ts
    index.ts
```

Package name:

```text
@sugu/payment-core
```

Responsibilities:

- provider-neutral payment-intent contracts
- normalized statuses
- provider capability flags
- idempotency/correlation types
- normalized error taxonomy
- no secrets
- no network calls
- no Orange SDK/client dependency

Server-only Orange implementation:

```text
supabase/functions/_shared/payments/orange-money/
  adapter.ts
  auth.ts
  mapper.ts
  schemas.ts
  reconcile.ts
```

If the deployed runtime later requires a different trusted server package, the same rule applies: Orange credentials and API calls stay in trusted server code only.

Apps may import `@sugu/payment-core` types but MUST NOT import the server Orange adapter.

---

## 6. Provider-neutral adapter contract

Canonical conceptual interface:

```ts
type PaymentProviderCode = 'orange_money'

type ProviderPaymentStatus =
  | 'created'
  | 'awaiting_customer'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'unknown'

type ProviderCapabilities = {
  createPayment: boolean
  queryPayment: boolean
  callbackOrWebhook: boolean
  refund: boolean
}

type PaymentProviderAdapter = {
  code: PaymentProviderCode
  capabilities(): ProviderCapabilities
  createPayment(input: CreateProviderPaymentInput): Promise<CreateProviderPaymentResult>
  getPaymentStatus?(input: GetProviderPaymentStatusInput): Promise<ProviderPaymentResult>
  verifyCallback?(input: VerifyProviderCallbackInput): Promise<VerifiedProviderEvent>
  refund?(input: ProviderRefundInput): Promise<ProviderRefundResult>
}
```

Capability values for Orange MUST be derived from the active official Orange contract/API version rather than guessed.

---

## 7. Internal payment state machine

Orange-specific provider states are mapped to Sugu's stable internal states.

```text
created
  |
  v
awaiting_customer
  |
  v
processing
  |-------------------|
  v                   v
succeeded            failed
  \
   +--> reconciliation complete

created/awaiting_customer may also -> cancelled / expired
unknown -> reconciliation queue
```

Rules:

1. Initiating an Orange Money payment NEVER marks an order paid.
2. Client redirect/return state is not authoritative proof of payment.
3. Only a verified provider response/event/status reconciliation can create/transition a successful canonical payment.
4. Duplicate provider callbacks/status confirmations are idempotent.
5. Unknown or conflicting states create reconciliation work; they do not silently guess success.
6. A successful provider payment must be persisted before order paid/fulfillment state is derived.

---

## 8. Commerce payment flow — Sugu Commerce

Canonical flow:

```text
Checkout
  -> choose Orange Money
  -> Sugu creates local payment attempt + idempotency key
  -> trusted server requests Orange Money payment
  -> customer completes Orange Money OTP/payment journey
  -> Sugu receives/queries authoritative provider status
  -> provider result normalized
  -> `record_provider_payment_result` command runs idempotently
  -> `payments.status = succeeded` only on verified success
  -> order balance recalculated
  -> order status/notification updated
```

The UI must support:

- payment initialization
- customer instructions in French (`fr-ML`)
- waiting/processing state
- retry where safe
- cancellation/expiry state
- failure state with non-destructive retry
- success state
- delayed confirmation state
- return to order-status page

Do not ask the customer to expose their Orange Money secret code to Sugu. Sugu only handles the provider-approved OTP/payment experience.

---

## 9. Sugu Business in-store flow

Cash remains supported.

Orange Money may be initiated from Sugu Business when the active Orange API/merchant agreement supports the required application flow.

Rules:

- integrated Orange Money payment is online-required unless Orange explicitly provides an offline-safe mechanism
- an offline POS sale may record a separate **manual mobile-money payment** only under the existing manual-verification workflow; it MUST NOT pretend to be API-verified Orange Money
- API-verified and manually confirmed mobile-money records must be visibly distinguishable in audit/history
- when connectivity returns, a manual payment is never automatically transformed into an API payment

Recommended payment source field:

```text
source: manual | provider_api
```

---

## 10. Sugu subscription billing through Orange Money

Sugu's own subscription money is a separate platform billing domain.

Initial Orange Money subscription model:

```text
Sugu billing invoice / renewal due
  -> merchant chooses/pays with Orange Money
  -> Sugu creates subscription payment attempt
  -> Orange Money payment journey
  -> verified success
  -> billing payment recorded
  -> subscription state/paid-through date updated idempotently
```

Do **not** assume automatic recurring debit is available through Orange Money Web Payment unless the current Orange contract/API explicitly provides it.

Until recurring authorization is officially supported and contracted, Sugu subscription renewal is modeled as a periodic invoice/payment request rather than an invisible automatic debit.

Changing the subscription payment provider must not alter plan, entitlement or price-version semantics from `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`.

---

## 11. Data model additions

### `payment_provider_connections`

Tenant-aware configuration metadata for merchant commerce payments.

Suggested fields:

- `id`
- `merchant_id`
- `provider_code` = `orange_money`
- `mode: merchant_owned | platform_managed`
- `environment: sandbox | production`
- `status: disconnected | pending_review | connected | action_required | disabled`
- `merchant_external_id` nullable
- `credential_secret_ref` nullable — reference only, never plaintext credential
- `capabilities jsonb`
- `connected_at`
- `last_verified_at`
- `last_error_code` nullable
- timestamps

Unique active configuration per `(merchant_id, provider_code, environment)` unless an ADR explicitly supports multiple accounts.

### `payment_provider_attempts`

Commerce-side external payment lifecycle.

- `id`
- `merchant_id`
- `order_id`
- `payment_id` nullable until canonical success record exists
- `provider_code`
- `provider_connection_id`
- `provider_reference` nullable
- `client_reference` unique/idempotent
- `amount`
- `currency`
- `status`
- `provider_status_raw` nullable sanitized text/code
- `failure_code` nullable
- `expires_at` nullable
- `created_at`
- `updated_at`

Do not store provider secret material or OTP values.

### `payment_provider_events`

Idempotent integration/reconciliation log.

- `id`
- `merchant_id` nullable only for platform billing events where merchant resolution is pending
- `provider_code`
- `provider_event_id` nullable where provider supplies one
- `provider_reference` nullable
- `event_type`
- `payload_hash`
- `received_at`
- `processed_at` nullable
- `processing_status`
- `correlation_id`
- sanitized diagnostic metadata

Raw sensitive provider payload retention must be minimized and follow data-retention/security policy.

### Existing `payments`

Keep provider-neutral fields and add/standardize:

- `provider = 'orange_money'`
- `provider_reference`
- `provider_attempt_id` nullable
- `source: manual | provider_api`
- canonical `status`

Successful provider reference uniqueness must prevent double-crediting the same Orange transaction.

### Subscription billing

Use separate platform tables, for example:

- `subscription_invoices`
- `subscription_payment_attempts`
- `subscription_payments`

They may contain `provider_code = 'orange_money'`, but they MUST NOT write to merchant-commerce `payments`.

---

## 12. Credentials and OAuth

Orange Developer provides application credentials including Client ID and Client Secret. Orange's general API onboarding uses OAuth 2.0 client credentials to obtain a bearer token.

Rules:

- Client secrets never enter web bundles, React Native bundles or Electron renderer code.
- Secrets never live in committed `.env` files.
- Database stores secret references/connection metadata, not plaintext credentials.
- Access tokens are server-side and short-lived/cached only according to provider rules.
- Never log authorization headers, client secrets, access tokens, customer OTPs or full sensitive callback payloads.
- Rotate credentials through operational secret-management procedures.
- Sandbox and production credentials are separate.

The implementation agent must verify the current Orange OAuth endpoint and token requirements from official Orange docs before coding. At documentation revision time, Orange's official quickstart uses OAuth client credentials via `https://api.orange.com/oauth/v3/token`.

---

## 13. Idempotency and references

Sugu must generate its own immutable correlation/idempotency reference before contacting Orange.

Minimum uniqueness rules:

- one Sugu `client_reference` per logical payment attempt
- duplicate request retry returns/reuses the existing attempt when safe
- provider reference cannot produce two successful `payments`
- callback/event processing idempotent by provider event id where available, otherwise by a documented composite/provider-reference strategy
- status polling and callback processing converge on the same reconciliation command

Never use a browser session id as a payment idempotency key.

---

## 14. Callback / status reconciliation

Because provider callback mechanics are contract/API-version specific, implementation MUST verify current official Orange behavior.

Sugu integration must support the strongest available confirmation method and always retain a reconciliation path:

1. verified Orange callback/webhook when the active API provides one
2. provider payment-status query when provided
3. scheduled reconciliation for attempts stuck in nonterminal/unknown states

Client return URLs are UX navigation only and cannot be treated as proof of payment.

Reconciliation worker behavior:

- retry transient failures with bounded backoff
- do not duplicate successful payment records
- flag stale `processing`/`unknown` attempts
- surface merchant/admin diagnostics without leaking credentials
- preserve provider request/correlation identifiers needed for Orange support

---

## 15. Refunds

Do not assume Orange Money Web Payment exposes an API refund operation.

At runtime the adapter declares `refund` capability according to the active Orange API/contract.

If API refund is supported:

- use trusted server adapter
- create refund attempt first
- reconcile provider success idempotently
- append canonical `refunds` record/state

If API refund is not supported:

- create a Sugu refund case
- mark external/manual Orange Money refund required
- authorized staff records the real refund reference after funds are returned
- original payment remains immutable

Never mark a refund succeeded only because a staff member clicked “refund”.

---

## 16. Payment configuration UX

Merchant settings: **Settings → Payments → Orange Money**.

Show:

- connection status
- environment indicator outside production
- merchant/account display identifier when safe
- last successful verification
- capability summary
- action required/error state
- disconnect/disable action subject to permission
- test-connection action in nonproduction where provider permits

Do not display secrets after initial secure entry/connection.

Sugu Commerce checkout only shows Orange Money when:

- merchant payment config is enabled
- connection is healthy/eligible
- order currency/country is supported
- server-side entitlement allows integrated payments

The server rechecks all of these; UI visibility is not authorization.

---

## 17. Localization

All Sugu-owned payment UI and error messages use `@sugu/i18n`.

MVP keys must exist in French, including concepts for:

- Pay with Orange Money
- payment awaiting confirmation
- complete payment on Orange Money
- temporary password / OTP guidance
- payment successful
- payment failed
- payment expired
- retry payment
- payment confirmation delayed
- manual verification required

Provider-generated wording/brand requirements must follow Orange's current brand/integration agreement and must not be unofficially rewritten where Orange requires exact copy.

Bambara translations are P1 and require human review per `26_BRAND_AND_LOCALIZATION.md`.

---

## 18. Permissions

Recommended capabilities:

```text
payment.record_manual
payment.orange_money.initiate
payment.orange_money.view_status
payment.orange_money.reconcile
payment.orange_money.refund
payment_provider.manage
payment_provider.view_diagnostics
```

Merchant owners/managers may manage payment connections subject to policy. Cashiers can initiate eligible customer payments but cannot view credentials or alter provider configuration. Platform billing Orange Money permissions remain separate from merchant order payment permissions.

---

## 19. Canonical errors

Add provider-independent and Orange-specific normalized error codes:

```text
PAYMENT_PROVIDER_UNAVAILABLE
PAYMENT_PROVIDER_NOT_CONFIGURED
PAYMENT_PROVIDER_CONNECTION_INVALID
PAYMENT_PROVIDER_AUTH_FAILED
PAYMENT_PROVIDER_REQUEST_FAILED
PAYMENT_PROVIDER_TIMEOUT
PAYMENT_PROVIDER_STATUS_UNKNOWN
PAYMENT_ALREADY_SUCCEEDED
PAYMENT_ATTEMPT_EXPIRED
PAYMENT_REFERENCE_CONFLICT
PAYMENT_CONFIRMATION_DELAYED
ORANGE_MONEY_MERCHANT_NOT_ELIGIBLE
ORANGE_MONEY_CUSTOMER_ACTION_REQUIRED
ORANGE_MONEY_PAYMENT_DECLINED
ORANGE_MONEY_PAYMENT_EXPIRED
ORANGE_MONEY_RECONCILIATION_REQUIRED
```

Raw Orange error strings are diagnostics, not business-logic conditionals.

---

## 20. Testing

### Unit

- Orange status -> Sugu status mapper
- provider error -> canonical error mapper
- amount/currency serialization
- capability mapping
- idempotency handling
- duplicate provider-reference rejection
- secret redaction

### Contract tests

Run against Orange's approved sandbox/test environment when credentials are available.

Test:

- OAuth token acquisition
- payment creation
- expected customer-action response
- success
- decline/failure
- expiry/cancellation where supported
- callback verification where supported
- payment-status query where supported
- token expiry/refresh
- malformed provider response
- transient API failure

### Integration/database

- successful provider result creates exactly one canonical payment
- duplicate callback does not double-credit
- polling after callback stays idempotent
- order balance updates correctly
- customer cannot spoof paid state
- tenant A cannot view tenant B attempts/connections
- no secrets exposed through RLS/client APIs
- subscription Orange payment never enters merchant commerce payment table

### E2E

Sugu Commerce:

```text
cart -> checkout -> Orange Money -> waiting -> verified success -> order confirmation
```

Also test failure, abandoned payment, delayed confirmation and retry.

### Security

- secrets absent from client bundles
- authorization headers redacted
- OTP never persisted
- callback endpoints reject invalid/unverifiable requests according to current Orange contract
- replayed events are harmless
- rate limits/abuse controls exist on payment creation

---

## 21. Observability

Track without sensitive payloads:

- Orange payment attempts
- initiation success/failure rate
- payment success rate
- confirmation latency
- provider API latency
- OAuth failures
- reconciliation backlog
- attempts stuck in unknown/processing
- duplicate/replayed event count
- refund cases requiring manual action

Metrics require `merchant_id`, environment and correlation ids where appropriate but must avoid customer secrets/OTP.

---

## 22. Milestone placement

### Milestone 0 — architecture only

- create `@sugu/payment-core`
- define provider-neutral contracts/status/errors
- define environment/secret placeholders
- record Orange Money as canonical provider decision
- verify current official Orange docs before any live integration command/code

### Milestone 1/2 — configuration foundations

- payment provider connection metadata/RLS
- entitlements for integrated payments
- admin/merchant configuration surfaces can be scaffolded behind feature flag

### Milestone 4 — Sugu Business payments

- preserve cash/manual methods
- Orange payment attempt/reconciliation domain implemented
- integrated in-store flow enabled only when current Orange API UX supports it and sandbox contract tests pass

### Milestone 5 — Sugu Commerce

- Orange Money integrated checkout is a **required MVP implementation target**
- sandbox/test implementation must be complete even if production activation awaits Orange Mali merchant approval
- manual mobile-money fallback may remain enabled under explicit merchant policy

### Monetization / paid-plan activation

- Orange Money is the default intended Sugu subscription payment provider for Mali
- merchant-initiated renewal payment flow is supported
- automatic recurring debit is not assumed unless Orange explicitly contracts/supports it

---

## 23. Production activation gate

Do not enable real Orange Money production payments until all are true:

- Orange Mali commercial/merchant approval complete
- settlement model for Sugu merchants explicitly approved
- production credentials stored securely
- current official API contract reviewed
- sandbox/UAT flows pass
- callbacks/status reconciliation verified
- RLS and payment security tests pass
- legal/privacy/terms disclose payment processing appropriately
- finance/support have reconciliation procedures
- rollback/disable switch exists
- monitoring/alerts enabled

Production activation is a human-controlled release action.

---

## 24. Agent rules

1. Search current **official Orange** documentation before implementation.
2. Prefer current API reference/merchant onboarding material over memory or tutorials.
3. Record verified Orange docs, API version and assumptions in `PROGRESS.md`/ADR.
4. Do not expose Orange credentials to any Sugu client.
5. Do not embed Orange-specific status strings in order/subscription domain logic.
6. Do not mark a payment successful from a redirect/return page alone.
7. Do not store customer Orange Money secret code or OTP.
8. Do not assume refund support.
9. Do not assume automatic recurring debit.
10. Do not assume Sugu can legally collect/settle funds for all boutiques under one merchant account.
11. Keep manual mobile-money records distinguishable from provider-verified Orange Money records.
12. Keep Sugu subscription money separate from merchant commerce money.
13. Make all callback/status handling idempotent.
14. Stop production activation if official Orange contract details conflict with this document; record an ADR and update the docs first.

---

## 25. Definition of done

Orange Money integration is implementation-complete when:

- provider-neutral payment core exists
- server-only Orange adapter exists
- current official Orange API reference is recorded
- sandbox/test payment flow passes
- canonical payment state is reconciled only from trusted provider evidence
- duplicate/replay paths are idempotent
- payment provider RLS/permissions pass
- Sugu Commerce French UX handles all payment states
- offline/manual distinction is correct
- refund capability is accurately represented
- observability/reconciliation exists
- Sugu subscription Orange Money path remains financially separate
- no secret/OTP exists in client/database logs
- production remains feature-gated until Orange Mali approval is complete
