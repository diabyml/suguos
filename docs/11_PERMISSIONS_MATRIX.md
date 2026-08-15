# Roles and Capability Permission Matrix

Status: Canonical authorization product policy

## 1. Principle

Roles are bundles of capabilities. Server authorization checks capabilities, not UI labels. UI hiding is convenience only and never the security boundary.

Baseline roles:

- `owner`
- `manager`
- `cashier`
- `sales_staff`
- `stock_manager`
- `accountant`
- `viewer`

Owner capabilities cannot be removed from the last active owner.

Legend: **Y** default allow, **L** limited/conditional, **N** default deny.

## 2. Merchant and staff

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| merchant.view | Y | Y | Y | Y | Y | Y | Y |
| merchant.edit_profile | Y | Y | N | N | N | N | N |
| merchant.edit_policies | Y | L | N | N | N | N | N |
| staff.view | Y | Y | N | N | N | N | N |
| staff.invite | Y | L | N | N | N | N | N |
| staff.change_role | Y | L | N | N | N | N | N |
| staff.disable | Y | L | N | N | N | N | N |
| billing.view | Y | L | N | N | N | L | N |
| billing.manage | Y | N | N | N | N | N | N |
| payment_method.manage | Y | Y | N | N | N | N | N |
| integration.whatsapp_manage | Y | Y | N | N | N | N | N |

Managers may not promote anyone to owner or alter/remove an owner unless explicit owner delegation is added later.

## 3. Catalog

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| catalog.view | Y | Y | Y | Y | Y | Y | Y |
| catalog.create | Y | Y | N | L | Y | N | N |
| catalog.edit_details | Y | Y | N | L | Y | N | N |
| catalog.change_price | Y | Y | N | N | N | N | N |
| catalog.change_cost | Y | Y | N | N | L | Y | N |
| catalog.publish | Y | Y | N | N | N | N | N |
| catalog.archive | Y | Y | N | N | L | N | N |
| catalog.import | Y | Y | N | N | L | N | N |

## 4. Inventory and purchasing

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| inventory.view | Y | Y | Y | Y | Y | Y | Y |
| inventory.adjust | Y | Y | N | N | Y | N | N |
| inventory.allow_negative_override | Y | L | N | N | N | N | N |
| stock_count.create | Y | Y | N | N | Y | N | N |
| stock_count.apply | Y | Y | N | N | L | N | N |
| transfer.create | Y | Y | N | N | Y | N | N |
| transfer.receive | Y | Y | N | N | Y | N | N |
| supplier.view | Y | Y | N | N | Y | Y | Y |
| supplier.manage | Y | Y | N | N | Y | L | N |
| purchase.create | Y | Y | N | N | Y | L | N |
| purchase.receive | Y | Y | N | N | Y | N | N |
| supplier_payment.record | Y | Y | N | N | N | Y | N |

`stock_count.apply` may be manager-only by merchant policy even if stock manager can count.

## 5. Sales, orders, discounts, returns

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| order.view | Y | Y | Y | Y | N | Y | Y |
| sale.create | Y | Y | Y | Y | N | N | N |
| sale.complete | Y | Y | Y | Y | N | N | N |
| discount.standard | Y | Y | L | L | N | N | N |
| discount.override | Y | Y | N | N | N | N | N |
| order.confirm_whatsapp | Y | Y | L | Y | N | N | N |
| order.cancel_pending | Y | Y | L | L | N | N | N |
| order.cancel_after_confirm | Y | Y | N | N | N | N | N |
| order.fulfill | Y | Y | Y | Y | N | N | N |
| return.create | Y | Y | L | L | N | N | N |
| refund.create | Y | Y | N | N | N | L | N |
| exchange.create | Y | Y | L | L | N | N | N |

Limited discounts obey merchant-configured maximum percentage/amount. Limited returns may require manager approval above threshold.

## 6. Payments, customer credit and cash

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| payment.view | Y | Y | Y | L | N | Y | Y |
| payment.record | Y | Y | Y | L | N | Y | N |
| payment.void_unsettled | Y | Y | N | N | N | Y | N |
| customer_credit.use | Y | Y | L | L | N | Y | N |
| customer_credit.adjust | Y | Y | N | N | N | Y | N |
| cash_session.open | Y | Y | Y | N | N | N | N |
| cash_session.close | Y | Y | Y | N | N | N | N |
| cash_movement.manual | Y | Y | L | N | N | Y | N |
| expense.create | Y | Y | L | N | N | Y | N |
| expense.edit | Y | Y | N | N | N | Y | N |
| expense.delete_or_reverse | Y | Y | N | N | N | L | N |

## 7. Customers and messaging

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| customer.view | Y | Y | L | Y | N | Y | L |
| customer.edit | Y | Y | L | Y | N | L | N |
| customer.view_full_contact | Y | Y | L | Y | N | Y | N |
| customer.merge | Y | Y | N | N | N | N | N |
| message.transactional_send | Y | Y | L | Y | N | N | N |
| campaign.view | Y | Y | N | Y | N | N | N |
| campaign.create | Y | Y | N | L | N | N | N |
| campaign.send | Y | Y | N | N | N | N | N |

## 8. Reports and exports

| Capability | Owner | Manager | Cashier | Sales | Stock | Accountant | Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| report.sales | Y | Y | L | L | N | Y | Y |
| report.profit | Y | Y | N | N | N | Y | N |
| report.inventory | Y | Y | N | N | Y | Y | Y |
| report.cash | Y | Y | N | N | N | Y | N |
| report.receivables | Y | Y | N | N | N | Y | N |
| export.csv | Y | Y | N | N | L | Y | N |
| export.customer_pii | Y | N | N | N | N | L | N |

## 9. Branch scoping

Capabilities are evaluated together with membership branch scope.

- `all_branches` membership may act on any merchant branch.
- branch-scoped membership may only view/mutate records associated with allowed branches unless the capability explicitly operates at merchant level.
- owner defaults to all branches.
- cross-branch transfer requires access to both source and destination or manager/owner override.

## 10. Approval thresholds

Merchant settings may define approval thresholds for:

- maximum cashier discount
- maximum cashier return value
- post-confirmation cancellation
- negative-stock override
- cash variance tolerance
- manual customer-credit adjustment

If threshold is exceeded, the domain command returns `APPROVAL_REQUIRED`; do not partially apply the transaction.

## 11. RLS/server enforcement

RLS handles tenant visibility. Capability enforcement may be implemented with security-definer functions/RPC authorization helpers only after careful privilege review. Never rely on client-provided role/capability arrays.

Every privileged action must have:

- authenticated actor
- active membership
- merchant match
- branch scope check where relevant
- capability check
- audit record for sensitive operations


### Subscription entitlement boundary

`billing.view` permits reading the merchant-safe subscription/entitlement summary. `billing.manage` permits owner-initiated commercial actions exposed by Sugu (for example opening a future self-serve upgrade flow); it **does not** grant permission to edit plan definitions, prices, entitlements or overrides. Those are platform-controlled operations governed by `17_PLATFORM_ADMIN_AND_SUBSCRIPTIONS.md` and `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`. Merchant owner status never bypasses Sugu entitlement enforcement.

## Orange Money provider permissions

Canonical additional capabilities:

- `payment.orange_money.initiate`
- `payment.orange_money.view_status`
- `payment.orange_money.reconcile`
- `payment.orange_money.refund` when provider capability exists
- `payment_provider.manage`
- `payment_provider.view_diagnostics`

Cashiers may initiate eligible customer payments but cannot access credentials/provider configuration. Owner/manager may manage merchant payment connection according to policy. Platform subscription-payment administration remains separate from merchant-commerce permissions.
