# Sugu Business Desktop — Electron

Status: Canonical desktop product + application specification  
Priority: **P1 required product surface** (architecture must be preserved during MVP)  
Primary target: Windows x64 desktop/laptop shop operators who benefit from keyboard, large-screen, printer, scanner and file workflows; macOS/Linux are later packaging targets.

---

## 1. Product role

The Electron application is the **desktop Sugu Business back-office client**. It is not a separate ERP, does not own a second database, and must not fork business rules from mobile.

Sugu OS therefore has three coordinated surfaces:

1. **Sugu Business Mobile — Back Office**: phone-first shop operations, offline sales and field/mobile workflows.
2. **Sugu Business Desktop — Back Office**: keyboard/large-screen POS, dense inventory/purchasing/reporting, desktop hardware and file operations.
3. **Sugu Commerce — Front Office**: public storefront, WhatsApp-assisted ordering and customer communications.

All three use the same Supabase tenant, catalog, inventory ledger, customers, orders, payments, permissions and reporting definitions.

> Desktop parity rule: when desktop and mobile expose the same domain capability, they must call the same canonical command/RPC and obey the same state machine, permissions, money rules and audit semantics.

---

## 2. Desktop stack

### Monorepo ownership

The desktop client lives at `apps/sugu-business-desktop` inside the canonical pnpm/Turborepo monorepo. It consumes shared business packages through declared `workspace:*` dependencies and must never import source files from `apps/sugu-business-mobile` or `apps/sugu-commerce-web`. Full rules are in `25_MONOREPO_ARCHITECTURE.md`.


### Electron shell

- Electron, current stable version selected at implementation time.
- Electron Forge for development packaging/distribution unless an ADR selects another maintained toolchain.
- TypeScript strict mode for main, preload and renderer.
- One main application window for v1; secondary windows only for justified native workflows such as print preview or OAuth/deep-link handling.

### Renderer

- React.
- TanStack Router for client-side desktop navigation.
- TanStack Query for remote/server-state orchestration.
- TanStack Form for non-trivial forms.
- TanStack Table for inventory, orders, purchasing, customers and reports.
- Tailwind CSS.
- shadcn/ui.
- Shared design tokens from `packages/design-tokens`.
- Supabase JS client using the publishable/anon client credential and authenticated user session; never a service-role credential.

### Local/offline layer

- SQLite database owned by the Electron **main process**, not directly by the renderer.
- Durable outbox implementing the same command-envelope/idempotency contract as mobile.
- Local repositories exposed to the renderer only through a narrow typed preload API.
- Shared pure sync/domain types should live in packages reusable by mobile and desktop.

Do not introduce TanStack DB, PowerSync, RxDB or another sync engine merely because desktop is added. A sync-engine change is an ADR and must preserve the documented command/idempotency semantics.

---

## 3. Process architecture

```text
Electron Main Process
├─ app/window lifecycle
├─ local SQLite + migrations
├─ outbox worker / connectivity orchestration
├─ secure token persistence adapter
├─ file dialogs / import-export files
├─ printer / hardware adapters
├─ auto-update lifecycle
└─ IPC handlers
        ▲
        │ validated, allowlisted IPC
        ▼
Sandboxed Preload
└─ contextBridge exposes tiny typed `window.merchantOS` API
        ▲
        │
        ▼
React Renderer
├─ TanStack Router
├─ TanStack Query
├─ TanStack Form
├─ TanStack Table
├─ Tailwind / shadcn/ui
├─ authenticated Supabase RLS reads/safe CRUD
└─ desktop feature UI
        │
        ▼
Supabase
├─ Auth
├─ Postgres + RLS
├─ RPC/domain commands
├─ Storage
├─ Realtime
└─ Edge Functions
```

### Responsibility rule

The renderer may use Supabase directly for the same RLS-safe reads/simple writes allowed to the web client. Privileged desktop operations—filesystem, SQLite, printer, OS secrets, updater, shell/deep links—must go through typed preload/main-process APIs.

Transactional business mutations still go through the canonical Postgres RPC/domain command layer. Electron main process is **not** an alternative authority for inventory, payments, orders or permissions.

---

## 4. Desktop information architecture

Recommended sidebar:

```text
Overview
Sales / POS
Orders
Products
Inventory
Customers
Suppliers
Purchases
Expenses
Cash
Reports
Staff
Settings
Sync / Diagnostics
```

Desktop should preserve familiar domain labels from mobile, but layouts may be denser and optimized for pointer/keyboard workflows.

### Global shell

- Merchant switcher.
- Branch selector when multi-branch operations are enabled.
- Global search/command entry point.
- Connectivity/sync indicator.
- Pending offline command count.
- New WhatsApp order indicator.
- Current cash-session state for POS users.
- User/profile menu.
- Version/update status in settings/diagnostics.

---

## 5. Desktop dashboard

Desktop dashboard has the same canonical metrics as mobile, with denser presentation:

- sales today / selected date range
- orders by channel/status
- cash vs mobile money/payment mix
- gross profit estimate
- low-stock products
- customer receivables
- expenses
- cash-session status/variance alerts
- WhatsApp order funnel summary
- integration/sync health

Do not calculate alternative desktop-only metric formulas. `13_REPORTING_METRICS.md` is authoritative.

---

## 6. Desktop POS

Desktop POS is optimized for fast keyboard and scanner operation.

### Layout

Recommended three-area layout:

- left: search/category/product picker
- center: current basket lines
- right: totals, customer, payment and checkout actions

On smaller desktop windows the layout may collapse, but checkout must remain usable at the documented minimum supported viewport.

### Required P1 desktop POS behaviors

- product search by name/SKU/barcode
- add/remove/change quantity
- product variant selection
- attach/create customer
- line/order discount with same permissions as mobile
- tax profile display
- payment-method selection from merchant configuration
- split/partial payment where allowed by canonical sales rules
- cash received/change calculation as UI convenience only
- credit sale when authorized
- draft/restore sale
- complete sale
- receipt view/reprint/share/export
- offline durable sale queue using the same `complete_pos_sale` command envelope
- explicit sync-conflict/reconciliation UI

### Keyboard contract

Desktop must define shortcuts in one central registry and expose them in-app. Recommended defaults (change only if platform conflicts exist):

- `Ctrl/Cmd + K`: global search/command menu
- `F2`: focus product search
- `F4`: attach/select customer
- `F6`: payment panel
- `F8`: hold/save draft sale
- `F9`: complete sale when validation passes
- `Esc`: close current modal/panel, never silently discard a completed mutation

Do not hardcode shortcut listeners inside individual components. Shortcuts must respect focused text inputs and accessibility.

### Barcode scanners

Most USB/Bluetooth HID scanners should be treated as keyboard input first. Native scanner integrations are only added if required by specific hardware. Barcode parsing/debouncing must not accidentally interpret ordinary fast typing as a scan.

---

## 7. Orders and WhatsApp operations

Desktop order inbox supports:

- channel/status/date/customer filters
- dense table + detail pane
- new-order/requires-action indicators
- confirm/cancel/prepare/ready/fulfill commands
- pickup/delivery details
- payment state
- customer/order history context
- transactional-message delivery state where available

All order mutations use `12_DOMAIN_COMMANDS_AND_ERRORS.md`. Desktop does not invent status transitions.

---

## 8. Products and catalog

Desktop adds high-throughput management UX over the same catalog:

- table view with pagination/filter/sort
- create/edit/archive product
- variants
- categories
- SKU/barcode
- unit of measure
- price/cost/tax profile
- product image management
- storefront publication state
- bulk selection UI only when the corresponding bulk command is specified
- P1 CSV import through `16_IMPORT_EXPORT_AND_MIGRATION.md`

Desktop file selection uses native file dialogs through main/preload IPC; renderer code must not receive arbitrary filesystem power.

---

## 9. Inventory

Desktop inventory UX:

- inventory table by product/variant/branch
- on-hand/reserved/available
- low-stock filters
- movement history
- adjustment flow with reason
- stock-count workflow
- purchase receipt workflow
- P1 branch-transfer workflow
- negative-stock/reconciliation issue visibility

Never expose an editable `on_hand` field. All stock changes use canonical inventory commands/movements.

---

## 10. Customers and receivables

Desktop supports:

- customer search/table
- profile and contact details
- order/payment history
- outstanding balance
- later payment against eligible order
- tags/notes when enabled
- P1 statements, due dates, credit limits and debt-reminder workflow

Desktop bulk messaging/campaigns remain governed by `14_NOTIFICATIONS_AND_MESSAGING.md`; no local mass-send implementation.

---

## 11. Suppliers and purchasing

Desktop is the preferred dense workflow for:

- supplier directory
- purchase-order list/detail
- create/edit eligible draft PO
- partial receiving
- cost capture
- stock impact preview/result
- P1 supplier balances/payments/statements

Receiving must call the same transactional command as mobile.

---

## 12. Expenses and cash

Desktop supports:

- expense entry/list/filter
- receipt attachment through native file picker or drag/drop validation
- cash session open/close
- cash in/out
- expected vs counted cash
- variance
- P1 manager variance approval

Cash-session ownership rules remain those in `01_PRODUCT_REQUIREMENTS.md` and `12_DOMAIN_COMMANDS_AND_ERRORS.md`.

---

## 13. Reports and exports

Desktop is optimized for reporting:

- canonical reports from `13_REPORTING_METRICS.md`
- date/branch/channel/payment/product/category filters
- tables with pagination/sort
- CSV export
- print/PDF-friendly report view when useful

Exports must use documented server-side/report queries and must not expose rows outside the current tenant/branch permission scope.

---

## 14. Staff, settings and diagnostics

Desktop supports:

- staff list/invitations/disable
- role/capability display and allowed management operations
- merchant profile
- branch settings
- payment-method configuration
- WhatsApp integration status/reconnect entry points
- tax/receipt settings
- sync diagnostics
- app version/update state
- local database health information without revealing secrets

Support diagnostics must redact auth tokens, secrets and unnecessary customer PII.

---

## 15. Authentication and session persistence

Use the same Supabase Auth identity and merchant memberships as mobile/web.

Requirements:

- renderer never receives a service-role key
- refresh/access session persistence is implemented through a desktop storage adapter
- sensitive persisted session material should be protected through the main process using Electron `safeStorage` or an equivalent OS-backed credential mechanism selected by ADR
- sign-out clears local auth session material and tenant-scoped local caches according to retention policy
- merchant switching clears/rekeys tenant-scoped query state and selects the correct local partition
- privileged local IPC actions validate that the current renderer/window is trusted

Do not place plaintext refresh tokens in application logs, crash reports or unencrypted custom SQLite tables.

---

## 16. Offline desktop behavior

Desktop must use the same conceptual sync contract as mobile:

```text
Local optimistic write
      ↓
SQLite transaction
      ↓
Durable command_outbox
      ↓
Connectivity available
      ↓
Canonical RPC with idempotency key
      ↓
Remote success/failure
      ↓
Local reconciliation + query invalidation
```

### P1 desktop offline scope

Required:

- catalog/customer subset available locally
- POS sale completion offline
- offline expense queue
- durable command retry after app restart
- pending/failed command diagnostics
- exact-once server effect through idempotency
- documented offline sale reconciliation policy from `06_OFFLINE_SYNC_AND_EVENTS.md`

Online-only until separately specified:

- role/staff administration
- platform subscription changes
- WhatsApp connection setup
- server-generated historical reports not present locally
- external payment-provider initiation that requires network

### Local database ownership

- one app-managed SQLite database or versioned set of tenant partitions
- schema migrations versioned in source control
- main process owns connections
- renderer uses typed IPC repository methods
- local cache is disposable/rebuildable except unsynced outbox data, which must be protected from accidental reset

---

## 17. Desktop-native capabilities

Desktop-only capability adapters belong behind interfaces, for example:

```ts
interface DesktopPrinter {
  printReceipt(input: ReceiptPrintInput): Promise<PrintResult>
}

interface DesktopFileService {
  chooseImportFile(options: ImportFileOptions): Promise<SelectedFile | null>
  saveExport(input: ExportFileInput): Promise<SaveResult>
}

interface DesktopSecureStorage {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  delete(key: string): Promise<void>
}
```

Renderer features depend on these interfaces, not directly on Electron APIs.

---

## 18. Desktop hardware priority

| Capability | Priority |
|---|---|
| Keyboard-first POS | P1 |
| HID barcode scanner input | P1 |
| System/native receipt printing | P1 |
| Thermal printer adapter | P1 |
| Native file open/save | P1 |
| CSV import/export | P1 |
| Cash drawer adapter | P2 |
| Label printer | P2 |
| Scale integration | P2 |
| Customer-facing second display | P2 |
| Serial/COM specialized hardware | Future / device-specific |

Hardware integrations must fail gracefully. A printer/scanner failure must never roll back a sale that the canonical server/local command has already committed.

---

## 19. Desktop UX states

Every data screen must define:

- loading
- empty
- error
- permission denied
- offline/stale
- syncing/pending mutation where applicable
- partial data / unavailable integration state

Desktop should use toast/status surfaces for non-blocking feedback, but destructive or financially significant actions need explicit confirmations consistent with mobile.

---

## 20. Performance targets

Treat these as engineering targets, not legal SLAs:

- app shell should become interactive quickly on ordinary shop hardware
- product search should remain responsive with thousands of locally cached products
- large tables use pagination/virtualization rather than rendering entire merchant history
- main process must not be blocked by large CSV parsing, report generation or hardware waits; use workers/utility processes or chunked work when required
- local SQLite queries should be indexed for common POS/inventory lookups

Exact numeric performance budgets may be added after representative hardware is selected and benchmarked.

---

## 21. Accessibility and localization

- `fr-ML` is the complete MVP UI/default locale.
- `bm-ML` is P1 and requires complete human-reviewed coverage.
- Follow `26_BRAND_AND_LOCALIZATION.md`; desktop uses shared `@sugu/i18n` resources with Electron/Chromium locale detection only for preference bootstrap.
- Full keyboard navigation for primary POS/admin flows.
- Visible focus states.
- Semantic labels and accessible shadcn/Radix primitives.
- Do not make hover the only way to discover critical actions.
- Respect OS text scaling/zoom where practical.

---

## 22. Desktop acceptance criteria

Desktop P1 is not complete until:

1. Electron boots with secure main/preload/renderer separation.
2. Same Supabase user can access the same merchant as mobile.
3. Cross-tenant RLS tests apply equally to desktop credentials.
4. Catalog changes are shared with mobile/front office without duplication.
5. Desktop POS can complete a sale online through the canonical command.
6. Desktop POS can complete the specified offline sale flow and sync exactly once after restart/reconnect.
7. Inventory cannot be directly overwritten from desktop.
8. Orders/WhatsApp states use the same state machine.
9. Core desktop role/capability restrictions are server-enforced.
10. Receipt printing failure cannot corrupt a completed sale.
11. Scanner/file/print IPC is allowlisted and input-validated.
12. Auth secrets are not logged or stored in plaintext custom local storage.
13. Signed/packageable production artifact is produced for the selected desktop target.
14. Update mechanism and rollback/recovery runbook are documented/tested before broad distribution.
15. `PROGRESS.md`, `CHANGELOG.md`, traceability and checklist are updated.

---

## 23. Non-goals for desktop P1

- separate desktop-only business database
- separate order/inventory/customer models
- unrestricted filesystem access from renderer
- arbitrary shell command execution
- browser-like navigation to arbitrary external pages inside privileged windows
- full multi-window ERP workspace
- desktop-specific accounting subsystem
- silent forced updates during an active sale
- device-specific hardware integrations without a documented merchant need

---

## 24. Agent implementation rule

A coding agent implementing desktop must read, at minimum:

- `AGENTS.md`
- `02_TECHNICAL_ARCHITECTURE.md`
- `06_OFFLINE_SYNC_AND_EVENTS.md`
- `07_TESTING_SECURITY_OPERATIONS.md`
- `10_FEATURE_PRIORITY_MATRIX.md`
- `11_PERMISSIONS_MATRIX.md`
- `12_DOMAIN_COMMANDS_AND_ERRORS.md`
- `19_API_AND_DATA_CONTRACTS.md`
- `20_REQUIREMENTS_TRACEABILITY.md`
- `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`
- `23_DESKTOP_BACK_OFFICE_ELECTRON.md`
- `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md`
- `25_MONOREPO_ARCHITECTURE.md`

The agent must first reuse existing domain/query/validation packages where runtime-compatible and must not copy/paste business rules merely to make the desktop app independent.

## Orange Money desktop payment behavior

Sugu Business Desktop may initiate Orange Money only through the same trusted server API used by web/mobile. Electron main/preload is not a payment-provider authority and does not store Orange Client Secret/access tokens.

- renderer sees normalized client-safe attempt/status DTOs only
- network-required Orange payment is unavailable while offline
- manual mobile-money remains a distinct record type if merchant policy permits it
- browser/provider handoff must use safe Electron navigation rules from `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md`
- returning to the app is never proof of payment; server reconciliation is authoritative

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
