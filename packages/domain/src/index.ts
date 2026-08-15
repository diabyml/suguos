export type Brand<T, Name extends string> = T & { readonly __brand: Name }
export type MerchantId = Brand<string, 'MerchantId'>
export type MoneyMinor = Brand<number, 'MoneyMinor'>
export const DEFAULT_CURRENCY = 'XOF' as const
export function moneyMinor(value: number): MoneyMinor {
  if (!Number.isSafeInteger(value)) throw new TypeError('Money must be a safe integer minor-unit amount')
  return value as MoneyMinor
}
