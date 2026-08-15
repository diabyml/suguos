export const BOOLEAN_ENTITLEMENTS = [
  'pos_access',
  'inventory_access',
  'customer_management',
  'customer_credit',
  'purchasing_access',
  'expense_management',
  'cash_management',
  'basic_reports',
  'advanced_reports',
  'whatsapp_commerce',
  'campaigns_access',
  'desktop_access',
  'multi_branch',
  'data_export',
  'integrated_payments',
  'api_access',
] as const

export const LIMIT_ENTITLEMENTS = [
  'max_active_staff',
  'max_active_branches',
  'max_active_products',
  'max_monthly_orders',
  'max_monthly_campaign_recipients',
  'max_whatsapp_connections',
] as const

export const SUBSCRIPTION_STATUSES = [
  'trialing',
  'active',
  'past_due',
  'grace_period',
  'suspended',
  'cancelled',
  'expired',
] as const

export type BooleanEntitlement = (typeof BOOLEAN_ENTITLEMENTS)[number]
export type LimitEntitlement = (typeof LIMIT_ENTITLEMENTS)[number]
export type EntitlementCode = BooleanEntitlement | LimitEntitlement
export type EntitlementValue = boolean | number
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export interface EntitlementSnapshot {
  merchantId: string
  subscriptionStatus: SubscriptionStatus
  planCode: string
  planVersion: number
  snapshotVersion: string
  issuedAt: string
  validUntil: string
  values: Readonly<Partial<Record<EntitlementCode, EntitlementValue>>>
  usage?: Readonly<Partial<Record<LimitEntitlement, number>>>
}

export type EntitlementLeaseState = 'valid' | 'subscription_verification_required'

export const hasEntitlement = (
  snapshot: EntitlementSnapshot,
  code: BooleanEntitlement,
): boolean => snapshot.values[code] === true

export const entitlementLimit = (
  snapshot: EntitlementSnapshot,
  code: LimitEntitlement,
): number | undefined => {
  const value = snapshot.values[code]
  return typeof value === 'number' ? value : undefined
}

export const hasUsageCapacity = (
  snapshot: EntitlementSnapshot,
  code: LimitEntitlement,
  requestedDelta = 1,
): boolean => {
  if (!Number.isSafeInteger(requestedDelta) || requestedDelta < 0) return false

  const limit = entitlementLimit(snapshot, code)
  if (limit === undefined) return false

  const usage = snapshot.usage?.[code] ?? 0
  return Number.isSafeInteger(usage) && usage >= 0 && usage + requestedDelta <= limit
}

export const entitlementLeaseState = (
  snapshot: EntitlementSnapshot,
  now: Date = new Date(),
): EntitlementLeaseState => {
  const validUntil = Date.parse(snapshot.validUntil)
  return Number.isFinite(validUntil) && now.getTime() <= validUntil
    ? 'valid'
    : 'subscription_verification_required'
}
