export const queryKeys = { merchant:(merchantId:string)=>['merchant',merchantId] as const, entitlements:(merchantId:string)=>['merchant',merchantId,'entitlements'] as const }
