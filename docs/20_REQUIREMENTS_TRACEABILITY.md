# Requirements Traceability and Completeness Matrix

Status: Final audit authority

## 1. Purpose

This file prevents features from existing only as prose. Every major capability must map to product scope, data/domain design, user surface, authorization, command behavior, tests, and implementation milestone.

Coding agents should update this matrix if a new domain is added.

## 2. Core traceability

| Capability | Product | Data/Architecture | UX | Command/Rules | Security | Tests/Milestone |
|---|---|---|---|---|---|---|
| Tenancy/auth | 01 | 02,03 | 04 | 12 | 07,11 | 08 M1 |
| Catalog | 01 | 03,19 | 04,09 | 12 | 11 | 08 M2 |
| Inventory | 01 | 03,06 | 04 | 12 | 11 | 08 M3 |
| POS sales | 01 | 03,06,19 | 04 | 12 | 11 | 08 M4 |
| Payments | 01 | 03 | 04,09 | 12 | 11 | 08 M4/M5 |
| Orange Money API integration | 01,29 | 03,29 | 04,09,29 | 12,29 | 11,29 | 07,08 M4/M5,29 |
| Payment method configuration | 01,09 | 03 | 04,09 | 12 | 11 | 08 M1/M4 |
| WhatsApp orders | 01,05 | 03,05,19 | 04,09 | 12 | 07,11 | 08 M5 |
| WhatsApp connection lifecycle | 01,05 | 03,05 | 04 | 05 | 07,11 | 08 M1/M5 |
| Pickup/delivery | 01,15 | 03,15 | 09 | 12 | 11 | 08 M5+ |
| Returns/refunds | 01 | 03 | 04 | 12 | 11 | 08 M4+ |
| Exchanges | 10,18 | 03 extension | 04 extension | 12 | 11 | P1 |
| Customers | 01 | 03 | 04,09 | 12 | 11 | 08 M4 |
| Customer credit | 01 | 03 | 04 | 12 | 11 | 08 M4/P1 |
| Suppliers/PO | 01 | 03 | 04 | 12 | 11 | 08 M6 |
| Supplier balances | 10 | 03 extension | 04 extension | 12 | 11 | P1 |
| Expenses | 01 | 03,06 | 04 | 12 | 11 | 08 M7 |
| Cash sessions | 01 | 03 | 04 | 12 | 11 | 08 M7 |
| Reports | 01 | 13 | 04 | 13 | 11 | 08 M8 |
| Staff permissions | 01 | 03 | 04 | 11,12 | 07,11 | 08 M9 |
| Messaging | 05,14 | 03,05 | 09 | 14 | 07,11 | 08 M5/P1 |
| Campaigns | 10,14 | 03 extension | web | 14 | 11 | P1 |
| Import/export | 10,16 | 16,19 | mobile/web admin | 12,16 | 11 | P1 |
| Monetization plans/prices/entitlements | 10,17,28 | 03,28 | settings/admin + shared snapshot | 17,28 | 07,28 | 08 M0-M1/MVP |
| Automated subscription billing | 10,17,28 | 03,28 | settings/admin | 17,28 | 07,28 | P1 |
| Offline sync | 01 | 02,06 | 04 | 06,12 | 07 | M4 onward |
| Offline completed-sale reconciliation | 01 | 06,21 | 04 | 06,12,21 | 07,11 | 08 M4 |
| Audit/ops | 07 | 03,07 | diagnostics | 12 | 07 | all milestones |
| Pricing/tax/receipts | 01,21 | 03,21 | 04,09 | 12,21 | 11 | M4/M5 |
| Monorepo foundation | 00,01,10,25 | 02,25 | N/A | N/A | 07,25 | M0 |
| Desktop back office | 01,10,23 | 02,06,19,23,24 | 23 | 12,21,23 | 07,11,24 | P1-F |

## 3. Completeness gate for any feature

A feature is not specification-complete until all applicable questions have an answer:

### Product

- Who uses it?
- What problem does it solve?
- MVP/P1/P2/Future/Non-goal?
- What are success/acceptance criteria?

### Architecture

- Repository/workspace owner and package boundary per `25_MONOREPO_ARCHITECTURE.md`?
- Which shared packages are affected, and is the dependency direction legal?
- Does the change affect installed-client backward compatibility?

### Data

- Canonical entity/table or projection?
- Tenant/branch ownership?
- Money/quantity/time semantics?
- Historical snapshot requirements?
- Deletion/archive behavior?

### Workflow

- Legal states/transitions?
- Offline behavior?
- Idempotency/retry behavior?
- Conflict behavior?

### Security

- Which capability is required?
- RLS tenant rule?
- Branch scope?
- PII/secrets?
- Audit requirement?

### UX

- Entry point/navigation?
- loading/empty/error/offline states?
- destructive-action confirmation?
- canonical Sugu product naming?
- translation keys + complete `fr-ML` copy?
- locale/formatting/fallback behavior?
- offline translation availability where applicable?
- localization/accessibility?

### Integration

- desktop process/security boundary when Electron is involved?
- monorepo package owner/dependency direction and affected workspaces identified?
- privileged IPC/file/hardware/updater contract when applicable?
- provider/server boundary?
- webhook verification/dedupe?
- failure/retry semantics?

### Testing

- happy path?
- permission denial?
- cross-tenant test?
- duplicate retry?
- invariant rollback?
- offline/reconnect if applicable?

## Brand/localization traceability gate

For every user-visible feature, trace:

- surface: Sugu Business Mobile / Sugu Business Desktop / Sugu Commerce
- translation namespace/keys
- complete `fr-ML` resource coverage
- canonical error-code-to-message mapping
- date/number/money/quantity formatting requirements
- offline copy availability if the workflow is offline-capable
- accessibility/overflow/pseudo-localization coverage
- `bm-ML` translation/review status when P1 applies

`26_BRAND_AND_LOCALIZATION.md` is authoritative. A user-visible feature is not complete if it only works with hardcoded source-language strings.

---

## 4. Final pre-build audit

Before a coding agent starts a milestone, it must be able to identify:

1. authoritative requirements document
2. priority
3. database entities/migrations
4. command(s)
5. permission(s)
6. UI surface(s)
7. offline policy
8. errors
9. analytics/report effects
10. acceptance tests

If one is genuinely undefined, the agent records a blocker/product decision in `PROGRESS.md` rather than inventing business policy.
