export type PaymentProviderCode = 'orange_money'
export type ProviderPaymentStatus = 'created'|'awaiting_customer'|'processing'|'succeeded'|'failed'|'cancelled'|'expired'|'unknown'
export interface ProviderCapabilities { createPayment:boolean; queryPayment:boolean; callbackOrWebhook:boolean; refund:boolean }
export interface ProviderPaymentReference { provider:PaymentProviderCode; attemptId:string; idempotencyKey:string; correlationId:string }
