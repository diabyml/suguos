# Sugu Business Mobile — Back Office — React Native Specification


**Brand/localization:** the user-facing product name is **Sugu Business**. All production copy/formatting follows `26_BRAND_AND_LOCALIZATION.md`; `fr-ML` is MVP and critical offline French resources are bundled locally.

---

## Monorepo ownership

The mobile client lives at `apps/sugu-business-mobile`. It consumes portable first-party code through declared `workspace:*` dependencies defined by `25_MONOREPO_ARCHITECTURE.md`. Mobile must never import source from the Electron or web applications. React Native/Expo/SQLite/native integration code remains app-local or in explicitly native-only packages such as `ui-native`; portable business contracts belong in shared domain/contracts/authz/data-access/query-key/sync packages.

## 1. Target

Primary launch target: Android phones used in boutiques. iOS remains supported by architecture and test coverage but should not slow basic Android usability.

Core workflows must remain usable with intermittent connectivity.

---

## 2. Navigation

Recommended bottom tabs:

1. **Home**
2. **Sales**
3. **Orders**
4. **Inventory**
5. **More**

`More` contains customers, purchases, expenses, cash, reports, staff/settings.

Use nested stacks for create/edit/detail flows. Deep links must support order/product/customer routes from push notifications.

---

## 3. Global app states

Every major screen must handle:

- loading
- empty
- error
- offline with cached data
- pending local changes
- permission denied
- stale/syncing data where relevant

A visible but non-intrusive sync indicator should distinguish:

- online/synced
- online/syncing
- offline
- sync blocked by error

Do not block the entire app with a modal just because one sync operation failed.

---

## 4. Authentication screens

- phone entry
- OTP verification
- merchant selector if user belongs to multiple merchants
- first merchant onboarding
- session-expired recovery
- optional biometric/app-lock after core release

Phone normalization must be explicit and country-aware. Do not guess invalid country codes silently.

---

## 5. Home dashboard

Cards:

- today sales
- orders awaiting action
- low stock
- unpaid/partial customer orders
- today expenses
- cash session state

Quick actions:

- New sale
- Add product
- Receive stock
- New expense
- View WhatsApp orders

Activity feed:

- order created/confirmed/fulfilled
- stock adjusted
- purchase received
- payment recorded
- expense added

---

## 6. Sales module

### Sale builder

- product search
- category filter
- barcode scanner P1; preserve barcode lookup fields in MVP
- cart list
- quantity stepper/editor
- variant selector
- discount permission enforcement
- customer selector/create inline
- totals
- payment sheet

### Payment sheet

- amount due
- one or more payment entries
- method
- reference optional
- remaining balance
- “complete with balance due” only if merchant has credit feature enabled and actor has permission

### Offline

Sale completion produces a durable local command with client-generated order id and idempotency key. UI may show “Saved on device — sync pending.” The order must not be submitted twice after reconnect/app restart.

---

## 7. Orders module

Filters:

- All
- Needs action
- WhatsApp
- In-store
- Unpaid/partial
- Fulfilled
- Cancelled

Order detail:

- human order number
- source/channel
- customer
- items
- totals
- payment state
- timeline
- internal notes
- WhatsApp conversation shortcut/context where available
- action buttons based on legal state + permission

Actions must use server commands and show optimistic state only when reversible/safe.

---

## 8. Inventory module

### Inventory list

- product image/name
- variant
- on hand
- reserved
- available
- low-stock badge
- branch filter
- search

### Product detail

- prices/cost
- stock by branch
- movement history
- edit catalog
- adjust stock
- transfer stock

### Adjustment flow

Requires:

- quantity or target count according to UX choice
- reason code
- note for selected sensitive reasons
- actor identity

Server stores delta movement.

### Stock count

- create count
- optionally scope category/all
- capture counted quantities offline
- submit
- server calculates differences
- authorized user applies differences

---

## 9. Customers

List/search by name/phone.

Detail:

- contact
- balance
- total spend
- last purchase
- orders
- ledger/payments
- notes
- tags

Privacy:

- roles can be restricted from full phone/contact visibility if desired later
- never expose customer data across merchants

---

## 10. Purchases

- supplier list
- create PO
- add variant/quantity/cost
- place order
- receive partial/full quantities
- receiving must show expected vs received
- receiving creates stock immediately after server acceptance; offline receiving can be queued only if conflict rules are clearly implemented

For MVP, if offline purchase receiving is too risky, permit drafting offline but require connectivity to apply receipt. Record this temporary limitation in `PROGRESS.md` rather than hiding it.

---

## 11. Expenses

Fast entry designed for <30 seconds:

- amount
- category
- payment method
- payee optional
- note optional
- receipt photo optional

Offline expense creation is safe with idempotency and can queue.

---

## 12. Cash session

- show current session status
- opening float
- expected cash
- cash in/out
- close and count
- variance result

Closing should require connectivity if server reconciliation is necessary. If offline close is supported later, define deterministic reconciliation first.

---

## 13. Reports

Mobile reports prioritize summary and drill-down, not spreadsheet density.

- period picker
- headline metrics
- simple charts if useful
- ranked lists
- export/share

Heavy ad-hoc tables can remain web-only.

---

## 14. Settings

Merchant:

- profile
- branch(es)
- currency/timezone read-only after onboarding except owner
- negative-stock policy
- low-stock defaults
- receipt settings
- WhatsApp Commerce connection status
- notification preferences
- feature entitlements

Staff:

- invite member
- role
- disable member

Device:

- sync diagnostics
- local data size
- sign out
- app version/build

---

## 15. Native component system

Create small reusable primitives styled with NativeWind:

- `Button`
- `IconButton`
- `TextField`
- `MoneyField`
- `QuantityField`
- `SelectSheet`
- `Checkbox`
- `SwitchRow`
- `Card`
- `ListRow`
- `Badge`
- `EmptyState`
- `ErrorState`
- `OfflineBanner`
- `SyncBadge`
- `BottomSheet`
- `ConfirmDialog`
- `Screen`
- `SectionHeader`
- `Skeleton`

Use shared design tokens, but implementation remains native. Avoid building a giant custom UI framework before feature screens prove the primitives.

---

## 16. Forms

Use TanStack Form for forms with meaningful validation/conditional state.

Validation rules should be colocated in feature/domain schemas, not scattered across components.

Examples:

- product form
- sale payment form
- PO form
- expense form
- staff invite

Submit buttons must protect against accidental double-tap while preserving retry after failure.

---

## 17. Mobile query behavior

TanStack Query rules:

- query keys from factories
- reasonable stale times by domain
- cancel/replace stale detail queries after mutations
- invalidate narrowly
- do not invalidate entire app after every write
- offline mutation queue is not merely TanStack Query memory; durable commands live in SQLite
- app resume triggers selective sync/refetch
- network/focus managers integrate with React Native/Expo app state and connectivity

---

## 18. Android-specific practical requirements

- handle low-memory process death by persisting critical drafts/outbox
- keyboard-safe forms
- back-button behavior consistent
- camera/photo permissions only when feature invoked
- notification permission handling according to OS version
- no dependence on Google-only services for core business records

---

## 19. Mobile acceptance tests

Must cover at minimum:

- login and merchant selection
- add/edit/archive product
- create sale online
- create sale offline, restart app, reconnect, sync once
- duplicate retry does not duplicate order/payment/stock movement
- confirm/cancel WhatsApp order
- low-stock inventory display
- stock adjustment permission
- receive purchase
- expense offline sync
- close cash session
- deep link from order notification
- cross-tenant cache isolation when switching merchant


## 20. Returns and exchanges UX

MVP order detail must expose **Return items** to authorized staff for fulfilled orders. Flow:

1. select eligible original line(s) and quantity
2. choose return reason
3. choose disposition: restock/damaged/discard
4. choose refund/no-refund resolution permitted by role
5. review stock/refund effects
6. submit canonical `create_return` command

P1 exchange flow adds replacement variant/items and settles price difference through a linked replacement order. Never edit original order lines.

## 21. Fulfillment UX

WhatsApp/customer orders show fulfillment type and branch. Pickup orders expose ready/picked-up actions. Merchant-delivery orders expose ready/out-for-delivery/delivered actions where enabled. Delivery address is treated as sensitive customer data and shown only to permitted roles.

## 22. Customer receivables UX

MVP customer/order detail supports recording later payment against an outstanding order. P1 adds:

- due date
- credit limit
- overdue badge/filter
- statement view
- payment allocation
- share/send payment reminder action

## 23. Supplier finance UX — P1

Supplier detail adds purchase balance, payment history, outstanding purchases and record-payment action. Receiving and payment remain separate workflows.

## 24. Barcode and receipt hardware priorities

Per `10_FEATURE_PRIORITY_MATRIX.md`:

- camera barcode scan: P1
- external scanner integration: P1
- thermal/Bluetooth printing: P1
- cash drawer: P2

MVP receipt screen must support on-screen receipt and share/reprint/re-render without requiring printer hardware.

## 25. Import/onboarding admin — P1

Owner/manager may upload supported CSV import, preview validation results and commit approved rows. Large import processing is server-side. The mobile app may hand off dense error tables to web/admin if necessary, but must show job status and summary.

## 26. Priority rule

Any phrase in earlier sections such as "later" or "if easy" is superseded by `10_FEATURE_PRIORITY_MATRIX.md`.


## 27. Payment and integration settings

Owner/manager settings include:

- active POS/front-office payment methods
- manual payment instructions/display account fields
- method reference requirement
- WhatsApp connection status and reconnect/disconnect actions
- safe integration health/error summary

Integrated provider credentials are never entered into or stored in normal client-readable fields unless the provider's official authorization flow explicitly supplies a short-lived authorization artifact to a trusted server endpoint.

## Orange Money integrated payments

Sugu Business supports Orange Money as the canonical integrated digital provider for Mali, subject to the online/application flow supported by the current Orange API contract.

POS payment UX:

- show `Orange Money` only when the merchant method is enabled, entitled and connection-health checks pass
- initiating the payment creates a provider attempt but does not complete the sale as paid
- show French waiting/processing/delayed/success/failure/expired states from `@sugu/i18n`
- if Orange requires customer action/OTP, display only provider-approved guidance; never collect/store the customer's Orange Money secret code
- server reconciliation determines success; client navigation cannot force success
- integrated Orange Money requires connectivity
- offline POS may use the separate manual mobile-money workflow where merchant policy allows it
- receipt/audit history distinguishes `source = provider_api` from `source = manual`

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
