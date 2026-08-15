# Testing, Security and Operations

## 1. Test pyramid

### Unit tests

Pure rules:

- money totals/rounding
- order transition guards
- permission checks
- inventory formulas
- analytics metric calculations
- input normalization
- entitlement resolution/limit semantics
- subscription state/price-version/grandfathering helpers

### Database integration tests

Highest priority:

- RLS isolation
- RPC/domain commands
- inventory transactions
- reservation lifecycle
- payment/refund totals
- idempotency
- state machine enforcement
- audit/domain events

### Client integration tests

- repository + TanStack Query behavior
- offline outbox
- form validation
- sync conflict handling

### End-to-end

Critical journeys on web and mobile.

---

## 2. Mandatory database tests

Create fixtures for Merchant A and Merchant B and test with real user JWT contexts.

Cases:

- cross-tenant select/insert/update/delete denied
- role restrictions
- confirm order reserves once
- duplicate confirm command is idempotent or returns legal no-op/result
- cancel releases once
- fulfill consumes reservation and reduces on-hand once
- POS sale reduces on-hand once
- return restocks only when disposition says restock
- payment retry does not double credit
- refund retry does not double refund
- purchase receipt retry does not double stock
- merchant cannot mutate plan/price/entitlement definitions
- server command denies missing entitlement
- quantitative plan limit is enforced at exact boundary
- downgrade preserves existing merchant data while blocking disallowed growth
- expiring entitlement override falls back to base plan
- repeated subscription event/change is idempotent

---

## 3. Security baseline

### Secrets

Never ship:

- Supabase service-role key
- WhatsApp access tokens/app secrets
- payment provider secret keys
- signing secrets

in browser/mobile bundles.

Public Supabase client credentials are treated as public identifiers and protected through RLS; privileged secrets stay server-side.

### RLS

- enabled before client feature is considered done
- policy tests required
- privileged functions validate authorization internally
- `security definer` functions use hardened search path and minimal grants

### Authentication

- short-lived access token/session model through Supabase Auth
- refresh/session storage according to official mobile/web guidance
- phone OTP primary option for merchant usability
- optional MFA for owners later

### Authorization

UI hiding is not security. Database/RPC must reject forbidden actions.

### PII

- minimize customer data collected
- redact PII from logs/errors
- restrict conversation/media retention
- define data export/deletion support process before scale

### Audit

Sensitive mutation actions write immutable audit records with actor and timestamp.

---

## 4. Threat scenarios to test

- user edits request body merchant id to another tenant
- cashier calls refund RPC directly
- attacker guesses order UUID
- webhook replay
- duplicate mobile retry after timeout
- malicious price supplied from client
- stale offline sale attempts to oversell
- storage path traversal/foreign merchant asset access
- staff member disabled while session remains active
- service function maps external WhatsApp account to wrong merchant

---

## 5. Observability

Capture:

- structured app errors
- Edge Function errors/latency
- webhook event status
- integration job attempts
- sync failures by error code
- crash reports
- key business command failure rates

Correlation IDs:

- request/command id
- idempotency key
- webhook event id
- merchant id where safe
- aggregate id

Do not log access tokens or full customer message content by default.

---

## 6. Health dashboards

Platform operator should eventually see:

- webhook failure rate
- queued/dead integration jobs
- mobile sync blocked count
- payment provider webhook failures
- database/API error trend
- WhatsApp connection health

These are operations metrics, not merchant analytics.

---

## 7. Backup and recovery

Before production:

- verify database backup configuration appropriate to paid/production plan
- test restore procedure in non-production
- define RPO/RTO target
- keep migration history in source control
- ensure storage critical assets have a recovery strategy
- export integration configuration metadata needed to rebuild connections, excluding secrets from repo

A backup that has never been restored in a test is not considered verified.

---

## 8. Environments

At minimum:

- local developer Supabase
- staging
- production

Rules:

- different projects/credentials
- never use production service key locally
- seed only synthetic data outside production
- migrations promoted in same order
- production webhook endpoints/config separated from staging

---

## 9. Environment variables

### Mobile public/runtime

- Supabase URL
- Supabase publishable/anon client key as appropriate to current project setup
- app environment
- feature flag endpoint/config if used

### Desktop public/runtime

- same class of public Supabase config
- app environment
- update channel/feed metadata that is safe to ship
- no service-role/integration secret

Desktop signing credentials, publisher secrets and any privileged update credentials are CI/release secrets and never client runtime variables.

### Web public/runtime

- same class of public Supabase config
- public site URL

### Server/Edge only

- WhatsApp provider secrets/tokens
- payment provider secrets
- webhook signing secrets
- service-role/secret keys only where absolutely necessary
- observability DSN/secret if server-only

Document each variable in `.env.example` with no real secret.

---

## 10. CI gates

Every PR:

- install from lockfile
- TypeScript typecheck
- lint
- unit tests
- database tests where feasible
- migration validation
- generated Supabase types check
- web build
- mobile static/config checks
- desktop typecheck/security config checks when desktop exists

Release branch additionally:

- E2E smoke
- Android build smoke
- desktop packaged smoke/signature/update checks for desktop release branches
- staging migration + seed test
- RLS suite

---

## 11. Coding quality rules

- TypeScript strict
- no `any` without comment/justification
- no business logic in JSX render body
- no duplicated enum strings; import domain constants/types
- no SQL string building in UI
- no raw money floating-point arithmetic
- all user-visible errors mapped to actionable localized messages
- loading/empty/error states are part of feature acceptance

---

## 12. Analytics correctness tests

Fixture-based reports must reconcile:

- gross sales = fulfilled/completed order totals according to chosen metric definition
- net sales subtract refunds/discounts according to definition
- COGS from historical cost snapshots/movements
- gross profit = net sales - COGS
- expenses reported separately
- channel split sums to total
- cancelled orders not counted as sales
- duplicate webhook events do not duplicate metrics

Write metric definitions in code/docs before dashboard visuals.

---

## 13. Release checklist

- schema migrated
- generated types updated
- RLS suite green
- no pending P0/P1 security bug
- mobile offline sale scenario tested
- WhatsApp order lifecycle tested end-to-end
- payment/refund scenario tested
- monitoring active
- rollback/recovery instructions current
- `PROGRESS.md` and `CHANGELOG.md` updated


## 14. V2 domain security/test additions

Mandatory tests also include:

### Public storefront

- anonymous projection cannot read cost/private/internal fields
- unpublished products/variants unavailable
- opaque order-status token cannot access another order
- order number enumeration alone grants nothing

### Fulfillment

- branch-scoped user cannot dispatch/fulfill another branch order
- delivery address not exposed to unauthorized roles/public analytics
- duplicate fulfill/deliver commands do not double-deduct inventory

### Returns/refunds

- cumulative return quantity cap
- damaged/discard return does not restock
- refund cannot exceed refundable remainder
- return and refund rollback atomically on invariant failure

### Permissions

- default role matrix in `11_PERMISSIONS_MATRIX.md` has authorization tests for sensitive commands
- approval threshold returns `APPROVAL_REQUIRED` without partial write

### Messaging/campaigns

- opt-out/suppression prevents promotional job creation/send
- duplicate business event does not duplicate transactional message intent
- provider failure does not roll back order

### Imports

- preview does not create records
- commit retry does not duplicate rows
- opening stock uses ledger movement
- cross-tenant IDs in file cannot attach to another merchant

### Platform admin

- merchant auth cannot access platform endpoints
- entitlement checks are server-side
- billing webhook replay is idempotent
- billing provider event cannot mutate merchant customer `payments`
- historical price version remains stable for grandfathered subscription
- platform-sensitive action is audited

## 15. Specification completeness release gate

Before a feature is accepted, apply the checklist in `20_REQUIREMENTS_TRACEABILITY.md`. If the implementation introduces a new state, command, permission, error, metric or public field, the corresponding canonical document must be updated in the same change.


## 16. Electron desktop security and release testing

When `apps/sugu-business-desktop` exists, `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md` is mandatory release policy.

Minimum automated/asserted desktop security baseline:

- context isolation enabled
- sandbox enabled for merchant renderer
- Node integration disabled
- web security enabled
- restrictive CSP present
- raw `ipcRenderer` not exposed through preload
- IPC handlers validate schemas and trusted sender/window
- unexpected navigation/new-window behavior denied or safely externalized
- no service-role credential in renderer/main/preload/package output
- auth/session values excluded from logs
- local DB uses parameterized access and main-process ownership

Desktop E2E/release tests must include:

- authenticated tenant isolation
- online desktop sale
- offline sale → app restart → reconnect → exactly-once server effect
- printer failure after committed sale
- file import/export validation
- local outbox survival across supported app upgrade
- package/installer smoke test
- code-signing verification where required
- safe updater lifecycle on supported target

Desktop cannot be declared production-ready only because the React renderer works in a browser dev server.
---

## 17. Monorepo CI and dependency-boundary gates

`25_MONOREPO_ARCHITECTURE.md` is authoritative for repository structure. CI must enforce the monorepo rather than treating it as a folder convention.

Minimum gates:

- `pnpm install --frozen-lockfile` succeeds from repository root
- exactly one root pnpm lockfile is used
- workspace dependency graph has no cycles
- first-party internal dependencies resolve through the workspace
- no application imports source from another application
- shared packages do not leak DOM dependencies into mobile or React Native dependencies into web/desktop
- Electron imports remain out of ordinary renderer/shared packages
- root Turborepo lint/typecheck/test/build tasks operate across applicable workspaces
- schema-changing changes regenerate `packages/supabase-types` and fail CI when generated types are stale
- affected-package CI may optimize PR execution, but database/RLS/security/release invariants still run whenever their dependency surface changes
- release branches/main run the full release-critical validation suite

Deployments remain independent: monorepo source does not imply simultaneous mobile, desktop, web and backend release. Backend contract changes must account for installed mobile/desktop clients that can lag deployment.


## Localization and brand release gates

`26_BRAND_AND_LOCALIZATION.md` is mandatory for every user-facing surface. CI/release checks must include:

- canonical Sugu product/app naming in configured application metadata
- required `fr-ML` translation-resource completeness for implemented MVP namespaces
- missing/empty-key validation
- locale fallback tests
- XOF/date/quantity formatter tests
- pseudo-localization or equivalent layout-resilience checks for critical screens
- no business branching on localized error strings
- mobile/desktop critical flows render bundled French copy while offline
- `bm-ML` critical-flow smoke/resource coverage before Bambara is marked supported in P1

Bambara production copy requires human review; AI-generated translation alone is not a release-quality gate.

---

## Orange Money security and release gate

Orange Money production integration requires additional gates from `29_ORANGE_MONEY_API_INTEGRATION.md`:

- current official Orange API reference verified and recorded
- sandbox/UAT OAuth + payment flow tested
- Orange credentials/tokens absent from all client bundles and logs
- OTP/customer secret code never stored or logged
- provider callbacks/status responses replay-tested for idempotency
- duplicate provider reference cannot double-credit an order
- delayed/unknown status enters reconciliation instead of guessing success
- tenant isolation for provider connections/attempts/events passes
- Sugu subscription Orange payments cannot mutate merchant-commerce `payments`
- production is feature-gated until Orange Mali commercial/KYA and settlement approval is complete
