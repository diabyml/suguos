# Feature Priority Matrix

Status: Canonical scope authority

## Repository architecture authority

The unified implementation uses a **pnpm workspaces + Turborepo monorepo**. This is a mandatory Milestone-0 architecture requirement rather than a user-facing MVP/P1/P2 feature. `25_MONOREPO_ARCHITECTURE.md` is authoritative; separate first-party repositories are not an alternative implementation path.

---

## 1. Priority definitions

- **MVP** — required before first production launch to paying pilot merchants.
- **P1** — next release after MVP; architecture/data model must not block it.
- **P2** — valuable expansion; document extension points but do not build prematurely.
- **Future** — recognized roadmap item with no near-term implementation commitment.
- **Non-goal** — intentionally excluded from Sugu OS core unless strategy changes via ADR/product decision.

When another document says "later" or "if easy", this matrix wins.

## 2. Foundation and account

| Feature | Priority |
|---|---|
| Phone OTP sign-in | MVP |
| Multi-merchant membership | MVP |
| Merchant onboarding | MVP |
| Single default branch creation | MVP |
| Multi-branch data model | MVP |
| Multi-branch operational UI | P1 |
| Staff invites/disable | MVP |
| Custom roles/capability overrides | P2 |
| Capability-based authorization | MVP |
| Merchant profile/logo | MVP |
| Storefront profile/opening hours | MVP |
| Canonical Sugu/Sugu OS/Sugu Business/Sugu Commerce naming | MVP |
| Shared `@sugu/i18n` architecture | MVP |
| Complete `fr-ML` production UI | MVP |
| Locale-aware money/date/number/quantity formatting | MVP |
| Pseudo-localization and missing-key CI checks | MVP |
| Complete human-reviewed `bm-ML` translation coverage | P1 |
| Customer preferred locale + localized messaging selection | P1 |
| English user-facing locale | P2 |
| Biometric/app lock | P1 |

## 3. Catalog

| Feature | Priority |
|---|---|
| Categories/products/variants | MVP |
| Product images | MVP |
| SKU/barcode fields | MVP |
| Unit of measure | MVP |
| Cost and selling price | MVP |
| Publish to WhatsApp/storefront | MVP |
| Search/filter | MVP |
| Camera barcode scanning | P1 |
| Bluetooth/USB scanner integration | P1 |
| Bulk edit/archive | P1 |
| Product CSV import | P1 |
| Price lists / branch-specific price | P2 |
| Bundles/kits | P2 |

## 4. Inventory

| Feature | Priority |
|---|---|
| Ledger-based on-hand | MVP |
| Reserved/available | MVP |
| Manual adjustment with reason | MVP |
| Low-stock alerts | MVP |
| Purchase receiving | MVP |
| Stock count | MVP |
| Negative-stock policy | MVP |
| Transfer data model | MVP |
| Transfer UI/workflow | P1 |
| Batch/lot/expiry tracking | P2 |
| Serial numbers | Future |

## 5. In-store sales

| Feature | Priority |
|---|---|
| POS/manual sale | MVP |
| Draft sale | MVP |
| Customer attachment | MVP |
| Line/order discount | MVP |
| Partial/multiple payments | MVP |
| Merchant payment-method configuration | MVP |
| Tax profile / tax-inclusive mode | MVP |
| Deterministic discount allocation | MVP |
| Server-generated human order number | MVP |
| Customer credit balance | MVP |
| Receipt share | MVP |
| Receipt reprint | MVP |
| Camera barcode sale lookup | P1 |
| Thermal/Bluetooth printing | P1 |
| Cash drawer integration | P2 |
| Offline sale durable sync | MVP |

## 6. Returns and exchanges

| Feature | Priority |
|---|---|
| Partial/full return | MVP |
| Refund against payment | MVP |
| Restock vs damaged disposition | MVP |
| Store-credit resolution | P1 |
| Exchange workflow | P1 |
| Return without receipt | P2 |

## 7. Customer/receivables

| Feature | Priority |
|---|---|
| Customer profile/history | MVP |
| Outstanding balance | MVP |
| Later payment against order | MVP |
| Customer statement | P1 |
| Due date | P1 |
| Credit limit | P1 |
| Overdue report | P1 |
| WhatsApp debt reminder | P1 |
| Loyalty points/rewards | P2 |

## 8. Suppliers/purchasing

| Feature | Priority |
|---|---|
| Supplier directory | MVP |
| Purchase orders | MVP |
| Partial receiving | MVP |
| Supplier purchase balance | P1 |
| Supplier payments | P1 |
| Supplier statement | P1 |
| Supplier returns | P2 |

## 9. Expenses and cash

| Feature | Priority |
|---|---|
| Expense entry/category | MVP |
| Receipt image | MVP |
| Offline expense queue | MVP |
| Cash session open/close | MVP |
| Cash in/out | MVP |
| Variance | MVP |
| Manager variance approval | P1 |

## 10. WhatsApp/front office

| Feature | Priority |
|---|---|
| Connect/configure WhatsApp account | MVP |
| Integration health/reconnect state | MVP |
| Public storefront | MVP |
| Public catalog/product detail | MVP |
| Cart | MVP |
| Guest checkout | MVP |
| Pickup | MVP |
| Merchant delivery | MVP |
| Customer order-status link | MVP |
| WhatsApp order inbox in mobile | MVP |
| Transactional status messages | MVP |
| Manual mobile-money instructions/confirmation | MVP |
| Orange Money API adapter architecture + sandbox implementation | MVP |
| Orange Money integrated Sugu Commerce checkout | MVP |
| Orange Money production activation (subject to Orange Mali approval) | MVP external launch gate |
| Orange Money Sugu subscription renewal payment | P1 commercial activation |
| Additional payment provider adapters | P2 |
| Third-party delivery adapter | P1 |
| Pickup verification code | P1 |
| Abandoned-cart reminder | P1 |
| Back-in-stock opt-in notification | P1 |
| Customer campaigns/segments | P1 |
| Coupon code | P2 |
| Advanced promotion engine | P2 |
| AI sales assistant autonomy | Future, guarded |

## 11. Reporting

| Feature | Priority |
|---|---|
| Sales summaries | MVP |
| Channel/product/category sales | MVP |
| Payment mix | MVP |
| Expenses | MVP |
| Customer receivables | MVP |
| Stock valuation estimate | MVP |
| Low stock | MVP |
| Gross profit estimate | MVP |
| WhatsApp order funnel | MVP |
| CSV export | MVP |
| Cohort/retention analytics | P2 |
| Full BI warehouse | Future |

## 12. Import/export

| Feature | Priority |
|---|---|
| CSV report export | MVP |
| Product import | P1 |
| Opening inventory import | P1 |
| Customer import | P1 |
| Opening customer balances | P1 |
| Supplier import | P2 |
| Full merchant portable export | P1 |

## 13. SaaS/platform

| Feature | Priority |
|---|---|
| Plans + immutable/versioned plan packaging model | MVP |
| Versioned plan-price model (amounts configurable/TBD) | MVP |
| Entitlement definitions + plan-entitlement mapping | MVP |
| `@sugu/entitlements` shared snapshot/types package | MVP |
| Merchant subscription state model | MVP |
| Manual/admin pilot plan assignment | MVP |
| Server-side entitlement enforcement | MVP |
| Quantitative usage-limit architecture/enforcement | MVP |
| Merchant entitlement overrides with audit/expiry | MVP |
| Trial/past-due/grace/suspension/cancel/expired states | MVP |
| Downgrade data-preservation/over-limit behavior | MVP |
| Price versioning + grandfathering support | MVP |
| Offline entitlement snapshot/lease for Sugu Business | MVP |
| Final public FCFA price points | Commercial configuration; tune later |
| Self-serve subscription billing integration | P1 |
| Billing-provider webhook/reconciliation adapter | P1 |
| Support diagnostics | P1 |
| Feature flags | MVP |
| Cross-merchant marketplace | Non-goal |

## 14. Sugu Business Desktop

| Feature | Priority |
|---|---|
| Electron desktop back-office client | P1 |
| Windows x64 production target | P1 |
| macOS desktop package | P2 |
| Linux desktop package | P2 |
| Windows ARM package | P2 |
| Same merchant/auth/RLS as mobile/web | P1 |
| Desktop dashboard | P1 |
| Desktop POS core parity | P1 |
| Desktop WhatsApp/order inbox | P1 |
| Desktop catalog/inventory parity | P1 |
| Desktop customers/receivables parity | P1 |
| Desktop suppliers/purchasing parity | P1 |
| Desktop expenses/cash parity | P1 |
| Desktop reporting/CSV export | P1 |
| Desktop staff/settings parity | P1 |
| Desktop SQLite durable offline outbox | P1 |
| Offline desktop POS sale sync | P1 |
| Keyboard-first POS shortcuts | P1 |
| HID barcode scanner baseline | P1 |
| Native file open/save workflows | P1 |
| System receipt printing | P1 |
| Thermal printer adapter | P1 |
| Secure main/preload/renderer boundary | P1 release gate |
| OS-backed secure session persistence | P1 release gate |
| Code-signed production package | P1 release gate |
| Safe auto-update flow | P1 release gate |
| Cash drawer adapter | P2 |
| Label printer | P2 |
| Scale integration | P2 |
| Customer-facing second display | P2 |
| Specialized serial/COM hardware | Future |
| Multi-window ERP workspace | Future |

## 15. Explicit non-goals

- full general ledger/accounting suite
- payroll
- manufacturing/BOM/MRP
- customer native mobile app
- cross-merchant marketplace in core product
- automatic lending/credit underwriting
- autonomous price changes or money movement by AI
- multi-country tax compliance engine in MVP
