export interface QueryClientLike { from(relation:string): unknown }
export interface RepositoryContext { readonly client: QueryClientLike; readonly merchantId:string }
