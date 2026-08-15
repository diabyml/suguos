export const DOMAIN_ERROR_CODES = [
  'AUTH_REQUIRED',
  'MERCHANT_ACCESS_DENIED',
  'PERMISSION_DENIED',
  'VALIDATION_FAILED',
  'VERSION_CONFLICT',
  'DUPLICATE_COMMAND',
  'ENTITLEMENT_REQUIRED',
  'PLAN_LIMIT_REACHED',
  'SUBSCRIPTION_PAST_DUE',
  'SUBSCRIPTION_SUSPENDED',
  'SUBSCRIPTION_EXPIRED',
  'SUBSCRIPTION_VERIFICATION_REQUIRED',
  'INVALID_PLAN_VERSION',
  'SUBSCRIPTION_STATE_CONFLICT',
  'BILLING_EVENT_ALREADY_PROCESSED',
] as const

export const SUBSCRIPTION_EVENT_TYPES = [
  'trial_started',
  'plan_assigned',
  'plan_upgraded',
  'downgrade_scheduled',
  'downgrade_applied',
  'payment_succeeded',
  'payment_failed',
  'grace_started',
  'suspended',
  'resumed',
  'cancelled',
  'expired',
  'entitlement_override_added',
  'entitlement_override_expired',
  'provider_webhook_reconciled',
] as const

export const SUBSCRIPTION_EVENT_SOURCES = [
  'admin',
  'billing_provider',
  'system',
  'migration',
] as const

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number]
export type SubscriptionEventType = (typeof SUBSCRIPTION_EVENT_TYPES)[number]
export type SubscriptionEventSource = (typeof SUBSCRIPTION_EVENT_SOURCES)[number]

export interface DomainError {
  code: DomainErrorCode
  messageKey: string
  retryable: boolean
  details?: Record<string, unknown>
}

export interface CommandEnvelope<T> {
  merchantId: string
  idempotencyKey: string
  payload: T
  expectedVersion?: number
}

export interface SubscriptionEventContract {
  merchantId: string
  subscriptionId?: string
  eventType: SubscriptionEventType
  source: SubscriptionEventSource
  idempotencyKey: string
  providerEventId?: string
  occurredAt: string
  metadata?: Readonly<Record<string, unknown>>
}
