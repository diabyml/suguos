import { describe, expect, it } from 'vitest'
import { DOMAIN_ERROR_CODES, SUBSCRIPTION_EVENT_SOURCES, SUBSCRIPTION_EVENT_TYPES } from './index'

describe('monetization contracts', () => {
  it('publishes canonical subscription failure codes', () => {
    expect(DOMAIN_ERROR_CODES).toEqual(
      expect.arrayContaining([
        'ENTITLEMENT_REQUIRED',
        'PLAN_LIMIT_REACHED',
        'SUBSCRIPTION_SUSPENDED',
        'SUBSCRIPTION_VERIFICATION_REQUIRED',
        'BILLING_EVENT_ALREADY_PROCESSED',
      ]),
    )
  })

  it('keeps canonical event sources and lifecycle events stable', () => {
    expect(SUBSCRIPTION_EVENT_SOURCES).toEqual([
      'admin',
      'billing_provider',
      'system',
      'migration',
    ])
    expect(SUBSCRIPTION_EVENT_TYPES).toContain('plan_assigned')
    expect(SUBSCRIPTION_EVENT_TYPES).toContain('provider_webhook_reconciled')
  })
})
