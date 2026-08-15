export type OutboxStatus = 'pending'|'processing'|'blocked'|'succeeded'|'failed'
export interface OutboxCommand<T=unknown> { id:string; merchantId:string; commandName:string; idempotencyKey:string; createdAt:string; status:OutboxStatus; payload:T }
export interface OutboxStore { enqueue(command:OutboxCommand):Promise<void>; pending():Promise<readonly OutboxCommand[]> }
