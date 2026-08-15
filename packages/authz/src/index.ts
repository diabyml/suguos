export const CAPABILITIES = ['merchant.view','catalog.view','inventory.view','sale.complete','billing.view','billing.manage','payment.orange_money.initiate'] as const
export type Capability = (typeof CAPABILITIES)[number]
export const hasCapability = (granted: readonly Capability[], required: Capability) => granted.includes(required)
