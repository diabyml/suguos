import { describe, expect, it } from 'vitest'
import {
  entitlementLeaseState,
  entitlementLimit,
  hasEntitlement,
  hasUsageCapacity,
  type EntitlementSnapshot,
} from './index'

const snapshot: EntitlementSnapshot = {
  merchantId: 'merchant-1',
  subscriptionStatus: 'active',
  planCode: 'development_full_access',
  planVersion: 1,
  snapshotVersion: 'snapshot-1',
  issuedAt: '2026-08-13T00:00:00.000Z',
  validUntil: '2026-08-14T00:00:00.000Z',
  values: {
    desktop_access: true,
    max_active_staff: 5,
  },
  usage: { max_active_staff: 4 },
}

describe('entitlement resolution', () => {
  it('gates boolean features by stable entitlement code', () => {
    expect(hasEntitlement(snapshot, 'desktop_access')).toBe(true)
    expect(hasEntitlement(snapshot, 'whatsapp_commerce')).toBe(false)
  })

  it('keeps an absent numeric entitlement distinct from a zero limit', () => {
    expect(entitlementLimit(snapshot, 'max_active_staff')).toBe(5)
    expect(entitlementLimit(snapshot, 'max_active_products')).toBeUndefined()
  })

  it('allows usage up to the configured boundary and rejects beyond it', () => {
    expect(hasUsageCapacity(snapshot, 'max_active_staff', 1)).toBe(true)
    expect(hasUsageCapacity(snapshot, 'max_active_staff', 2)).toBe(false)
    expect(hasUsageCapacity(snapshot, 'max_active_products', 1)).toBe(false)
  })

  it('rejects invalid usage deltas', () => {
    expect(hasUsageCapacity(snapshot, 'max_active_staff', -1)).toBe(false)
    expect(hasUsageCapacity(snapshot, 'max_active_staff', 0.5)).toBe(false)
  })

  it('uses the server-issued timestamp without a hardcoded lease duration', () => {
    expect(entitlementLeaseState(snapshot, new Date('2026-08-14T00:00:00.000Z'))).toBe('valid')
    expect(entitlementLeaseState(snapshot, new Date('2026-08-14T00:00:00.001Z'))).toBe(
      'subscription_verification_required',
    )
  })
})
