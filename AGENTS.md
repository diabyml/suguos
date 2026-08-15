# AGENTS.md — Sugu OS

This file contains mandatory rules for any coding agent.

## Product model

Company = **Sugu**. Platform = **Sugu OS**. Back office = **Sugu Business** mobile + desktop. Front office = **Sugu Commerce**.

Use `sugu-os`, `apps/sugu-business-mobile`, `apps/sugu-business-desktop`, `apps/sugu-commerce-web`, and `@sugu/*` canonical workspace naming.

One merchant, one catalog, one inventory ledger, one customer graph, one order model, one payment model.

## Stack

Mobile:
- Expo + React Native
- Expo Router
- NativeWind stable
- TanStack Query
- TanStack Form
- Expo SQLite
- Supabase JS

Desktop:
- Electron + React
- TanStack Router/Query/Form/Table
- Tailwind CSS + shadcn/ui
- main-process SQLite + durable outbox
- secure preload/contextBridge APIs
- Supabase JS

Web/front office:
- TanStack Start/Router
- TanStack Query/Form/Table where appropriate
- Tailwind CSS
- shadcn/ui
- Supabase JS

Backend:
- Supabase Postgres/Auth/Storage/Realtime/Edge Functions
- RLS on exposed tenant data
- RPC for transactional domain commands

Repository:
- pnpm workspaces
- Turborepo task orchestration/caching
- one root `pnpm-lock.yaml`
- canonical boundaries from `25_MONOREPO_ARCHITECTURE.md`

Localization:
- canonical rules from `26_BRAND_AND_LOCALIZATION.md`
- i18next/react-i18next + `@sugu/i18n` shared resources/config
- `expo-localization` for mobile device locale detection
- `fr-ML` complete at MVP; `bm-ML` complete/human-reviewed at P1
- use `Intl`-based locale-aware formatting

## Non-negotiable rules

1. Read `PROGRESS.md`, `25_MONOREPO_ARCHITECTURE.md`, `26_BRAND_AND_LOCALIZATION.md`, and `27_OFFICIAL_SCAFFOLDING_AND_TOOLCHAIN_VERIFICATION.md` before Milestone 0/bootstrap work. Read `10_FEATURE_PRIORITY_MATRIX.md`, `11_PERMISSIONS_MATRIX.md`, `12_DOMAIN_COMMANDS_AND_ERRORS.md`, `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`, `28_MONETIZATION_SUBSCRIPTIONS_AND_ENTITLEMENTS.md`, and `20_REQUIREMENTS_TRACEABILITY.md` for any affected feature.
2. Do not duplicate canonical domains across apps.
3. Never disable RLS as a workaround.
4. Never expose service-role/integration secrets to clients.
5. Money uses integer amounts; never floats.
6. Inventory changes only through ledger commands/movements.
7. Orders use one shared state machine.
8. Critical mutations are idempotent.
9. Offline mobile/desktop mutations that affect orders/money/stock use a durable SQLite outbox.
10. External webhook processing is idempotent.
11. Realtime improves freshness; it is not the correctness mechanism.
12. Every schema change is a migration; regenerate types.
13. Add regression/invariant tests for bugs and domain commands.
14. Keep route/UI components thin; data access belongs in repositories/commands/hooks.
15. Use shadcn/ui on DOM surfaces (web and Electron renderer) only; use native components + NativeWind on mobile.
16. Update `PROGRESS.md` after every completed feature or bug fix.
17. Update `CHANGELOG.md` for user-visible changes.
18. Add ADR only for meaningful architectural decisions.
19. Do not start unrelated work.
20. Never claim done when tests/security/offline behavior required by the feature are missing.
21. `10_FEATURE_PRIORITY_MATRIX.md` is the scope authority; do not build P1/P2/Future work during MVP unless explicitly tasked.
22. Electron renderer must not have Node integration or raw Electron/IPC access; privileged APIs live behind validated preload/main-process contracts.
23. Desktop SQLite/filesystem/printing/updater access belongs to Electron main/preload architecture; never expose arbitrary filesystem or shell powers to renderer UI.
24. Desktop is another client of canonical Supabase/RPC business domains; never create desktop-only order, stock, payment or customer truth.
25. Never invent a new order/payment/inventory/fulfillment state when the canonical state model can represent it.
26. Use named commands and canonical errors from `12_DOMAIN_COMMANDS_AND_ERRORS.md`; do not add generic privileged mutation APIs.
27. Public storefront data must come from safe projections/functions and must never expose cost/internal/private fields.
28. A return is not a refund; preserve merchandise and money histories independently.
29. Provider-specific payment/delivery/message states are integration metadata, not core domain truth.
30. If a genuinely new product policy is needed, document the decision/blocker instead of silently choosing business behavior.
31. The unified system is a pnpm/Turborepo monorepo; do not create separate first-party repositories or nested lockfiles.
32. First-party workspace dependencies use `workspace:*`; do not reach across workspace folders with relative source imports.
33. Applications never import another application's source. Extract portable meaning into an existing/new justified shared package.
34. Workspace dependency cycles are forbidden. Do not suppress a cycle warning to finish a task.
35. Shared packages must have explicit runtime scope; never leak DOM/Electron dependencies into mobile or React Native dependencies into web/desktop.
36. Schema changes regenerate the single `packages/supabase-types` output; never maintain per-app generated DB types.
37. Root/Turborepo tasks orchestrate checks; package/app scripts own their actual tool commands.
38. Monorepo does not imply synchronized deployment; account for installed mobile/desktop compatibility when changing DB/RPC contracts.
39. Use canonical Sugu/Sugu OS/Sugu Business/Sugu Commerce naming; do not reintroduce obsolete working brands in production UI.
40. User-facing production copy belongs in `@sugu/i18n`; do not hardcode critical UI strings across app components.
41. Domain/API/RLS logic uses stable machine codes, never localized strings for branching/invariants.
42. Every user-facing feature change includes translation keys, complete `fr-ML` resources and relevant missing-key/layout tests.
43. Do not claim `bm-ML` support complete until human review and Bambara critical-flow gates pass.
44. Before initializing Expo, TanStack Start, Electron Forge, pnpm/Turborepo or Supabase tooling, search the current official maintainer documentation and verify the supported command/template/flags; never scaffold from memory.
45. Record each Milestone 0 official source, exact scaffold command, template/version choice and monorepo adaptation in `PROGRESS.md`.
46. Do not use unofficial app boilerplates when an official scaffold/template exists. If web access to official docs is unavailable, report bootstrap as blocked rather than guessing.
47. Official scaffold commands may change; current maintainer documentation wins for initialization mechanics, while Sugu docs remain authoritative for architecture, security, naming and product behavior.
48. Build monetization capability now: plan/version/price, entitlements, subscription state and server-side gating are foundation architecture even while final FCFA prices remain undecided.
49. Never gate product logic with plan-name strings or hardcoded prices. Gate by stable entitlement/limit codes resolved server-side.
50. Activated price/plan versions are historical contracts; create a new version for commercial changes and preserve grandfathering references.
51. Downgrade or subscription expiry must never delete merchant business data merely to satisfy plan limits.
52. Merchant customer-order payments and Sugu subscription/billing money are separate domains and tables.
53. Pilot/dev access must use real plan/entitlement configuration and code paths; do not add hidden unlimited client/server bypasses.
54. Mobile/desktop offline gated writes follow the canonical server-issued entitlement snapshot/lease policy; lease duration is configuration, not a hardcoded client constant.

## Before editing

- inspect existing code and workspace/package ownership
- inspect latest migrations/types
- identify tenant boundary
- identify authoritative domain command
- identify offline implications
- identify required tests

## Before finishing

Run the applicable:

- typecheck
- lint
- unit tests
- DB/RLS tests
- web build
- mobile checks
- desktop main/preload/renderer checks when desktop is touched
- Electron security assertions and packaged smoke when desktop release code is touched

Then record exactly what changed in `PROGRESS.md`.

## Orange Money mandatory rules

53. Orange Money is Sugu's canonical first integrated payment provider for Mali; core payment/domain code must remain provider-neutral.
54. Before Orange implementation, search current official Orange Developer documentation and record the verified API version/contract in `PROGRESS.md`.
55. Orange credentials, bearer tokens and customer OTP/secret codes must never enter client bundles, tenant-visible tables or logs.
56. A client redirect/return page can never mark an Orange Money payment successful.
57. Orange results/callbacks/status queries must reconcile idempotently through canonical provider-payment commands.
58. Do not assume Orange refund or automatic recurring-debit capability unless the current official contract explicitly supports it.
59. Manual mobile-money payments must remain distinguishable from API-verified Orange Money payments.
60. Do not assume Sugu can collect/settle for all boutiques under one Orange merchant account; production merchant/settlement model requires Orange Mali approval.
61. Sugu subscription Orange Money payments and merchant customer Orange Money payments remain separate money domains/tables.
62. Production Orange Money activation is human-controlled and requires the gate in `29_ORANGE_MONEY_API_INTEGRATION.md`.
