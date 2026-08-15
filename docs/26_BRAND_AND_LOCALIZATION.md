# Brand Identity and Localization — Sugu

Status: **Canonical product naming + cross-platform localization specification**  
Applies to: Sugu OS, Sugu Business mobile, Sugu Business desktop, Sugu Commerce web, notifications, receipts, exports, support/admin surfaces and shared monorepo packages  
Launch market: Mali  
Default launch locale: **French (Mali) — `fr-ML`**

---

## 1. Canonical brand decision

The company and product family use the **Sugu** brand.

### Brand hierarchy

| Layer | Canonical name | Meaning |
|---|---|---|
| Company | **Sugu** | Company/master brand |
| Platform | **Sugu OS** | Merchant operating system and shared commerce platform |
| Back office | **Sugu Business** | Merchant operations product on mobile and desktop |
| Front office | **Sugu Commerce** | Customer-facing storefront/WhatsApp commerce product |
| Category descriptor | Merchant operating system | Descriptive category, not the primary user-facing brand |

### Product surface names

- **Sugu Business Mobile** — Expo/React Native back office.
- **Sugu Business Desktop** — Electron back office.
- **Sugu Commerce** — TanStack Start storefront, cart, checkout and WhatsApp-assisted commerce surface.
- **Sugu OS** — shared Supabase/domain platform connecting all three surfaces.

Technical documentation may still use terms such as **back office**, **front office**, **WhatsApp Commerce**, **merchant OS**, or **boutique management** when describing behavior. Product UI, installers, app metadata and customer-facing copy should use the canonical Sugu names.

### Working positioning

Sugu is designed as business infrastructure for merchants, beginning with boutiques and retail businesses in Mali and preserving expansion to other merchant categories and African markets.

Working positioning sentence:

> **Sugu — the operating system for African merchants.**

This sentence is a working positioning line, not a legal trademark claim or immutable engineering constant. Marketing may revise it without changing domain architecture.

---

## 2. Naming constraints for engineering

### Repository

Canonical repository name:

```text
sugu-os
```

### Workspace scope

First-party TypeScript packages use:

```text
@sugu/*
```

Examples:

```text
@sugu/domain
@sugu/contracts
@sugu/validation
@sugu/authz
@sugu/i18n
@sugu/supabase-types
@sugu/data-access
@sugu/query-keys
@sugu/sync-core
@sugu/analytics
@sugu/design-tokens
@sugu/ui-web
@sugu/ui-native
```

### Application workspaces

```text
apps/sugu-business-mobile
apps/sugu-business-desktop
apps/sugu-commerce-web
```

Recommended private package names:

```text
@sugu/business-mobile
@sugu/business-desktop
@sugu/commerce-web
```

### Stable identifiers

Do not make database enum values, domain event names or API contracts depend on translated or marketing-facing product labels.

Good:

```text
order.confirmed
inventory.adjusted
PAYMENT_EXCEEDS_BALANCE
```

Bad:

```text
suguCommandeConfirmee
commande_confirmee_fr
```

Brand copy can change; machine contracts must remain stable.

---

## 3. Brand/legal readiness rule

The product documentation treats **Sugu** as the selected canonical brand for implementation.

Before public launch, the company owner must separately verify:

- legal company-name availability in the intended jurisdiction
- relevant trademark conflicts/classes
- domain-name availability and ownership
- social/app-store naming conflicts
- app/package identifiers

Codex must **not** invent claims that Sugu is registered, trademarked or legally cleared unless evidence is added to the repository.

Legal clearance may change the public brand without requiring a redesign of the business domain. If the canonical brand changes after implementation begins, record it in an ADR and update user-facing assets/package metadata while preserving stable database/domain identifiers where practical.

---

# Part II — Localization

## 4. Localization goals

Localization is a **Milestone-0 architectural requirement**, even though translation coverage expands by release phase.

Goals:

1. No production user-facing UI is built around hardcoded French strings scattered through components.
2. All three client surfaces use the same canonical locale identifiers and translation-key conventions.
3. Dates, times, numbers, quantities and currency are formatted using locale-aware APIs rather than manual string construction.
4. Domain logic and API behavior use machine-readable codes; localization belongs at the presentation/messaging boundary.
5. French is complete at MVP launch.
6. Bambara can be added without restructuring screens or business logic.
7. Merchant/customer-authored content is not silently machine-translated.
8. Offline clients retain the translations required to remain usable without network connectivity.

---

## 5. Locale roadmap

Canonical locale identifiers use BCP 47 style language/region tags.

| Locale | Language | Priority | Requirement |
|---|---|---:|---|
| `fr-ML` | French — Mali | **MVP** | Complete production UI and default locale |
| `bm-ML` | Bambara — Mali | **P1** | Full human-reviewed translation coverage |
| `en` | English | **P2** | Optional user-facing/admin expansion |
| pseudo locale | QA only | **MVP tooling** | Detect clipping, concatenation and unlocalized strings |

`fr-ML` is the canonical fallback locale.

### Bambara scope

Bambara support is not merely a language-picker label. P1 is complete only when:

- common mobile flows are translated
- desktop back-office flows are translated
- Sugu Commerce customer flows are translated
- validation/error messages are translated
- notifications and transactional templates have approved Bambara variants where provider rules permit
- receipts/customer-visible documents support Bambara presentation where selected
- translation coverage and overflow tests pass
- translations receive human review appropriate to the target market

Do not ship a language as “supported” when only navigation labels are translated.

---

## 6. Canonical localization stack

### Shared

Use:

- **i18next** as the core localization engine
- **react-i18next** for React bindings where appropriate
- JavaScript **Intl** APIs for locale-aware number/date/list/relative-time formatting
- shared resources/types/configuration from `@sugu/i18n`

Pin exact package versions in the root lockfile at implementation time. Version changes follow normal dependency-review policy; this specification defines capability and ownership rather than a permanent version number.

### Mobile

Sugu Business Mobile uses:

- `expo-localization` for device locale/system preferences
- shared `@sugu/i18n` resources/configuration
- app-local initialization/provider wiring

The mobile app must bundle the required production translations so core offline workflows do not require a network call to render labels/errors.

### Desktop

Sugu Business Desktop uses:

- shared `@sugu/i18n`
- Electron/Chromium locale information for first-run preference detection
- renderer localization through the same translation resources

The renderer must not request privileged Electron IPC merely to format ordinary locale-aware strings. Locale preference can be passed through a narrow config/bootstrap contract when main-process locale information is required.

### Web

Sugu Commerce uses:

- shared `@sugu/i18n`
- request/browser locale hints where available
- server/client-safe locale selection
- locale-aware metadata/customer-facing copy where applicable

Do not create a web-only translation key vocabulary for concepts that are shared with mobile/desktop.

---

## 7. Monorepo package

Add a canonical workspace:

```text
packages/i18n/
├─ src/
│  ├─ index.ts
│  ├─ locales.ts
│  ├─ create-i18n.ts
│  ├─ formatters.ts
│  ├─ keys.ts                 # generated/typed key surface if adopted
│  └─ resources/
│     ├─ fr-ML/
│     │  ├─ common.json
│     │  ├─ auth.json
│     │  ├─ catalog.json
│     │  ├─ inventory.json
│     │  ├─ sales.json
│     │  ├─ payments.json
│     │  ├─ customers.json
│     │  ├─ purchasing.json
│     │  ├─ cash.json
│     │  ├─ reports.json
│     │  ├─ settings.json
│     │  ├─ commerce.json
│     │  └─ errors.json
│     └─ bm-ML/               # P1 coverage; may begin empty/incomplete during MVP development
│        └─ ...
├─ package.json
└─ tsconfig.json
```

### Package responsibilities

`@sugu/i18n` owns:

- supported locale identifiers
- default/fallback locale
- namespaces
- canonical translation resources
- translation-key conventions
- portable i18next initialization helpers
- locale normalization
- pure number/date/currency formatting helpers where portable
- tests for translation-resource integrity

It does **not** own:

- React Native navigation
- Electron IPC
- browser routing
- merchant content translation
- WhatsApp provider credentials/templates IDs
- business/domain state

---

## 8. Dependency rules

`@sugu/i18n` is a presentation infrastructure package, not a domain package.

It may depend on lightweight localization libraries and portable formatting utilities.

It may consume stable canonical error/metric identifiers when mapping them to translation keys, but `domain`, `contracts`, `authz`, migrations and SQL must never depend on localized strings.

Preferred direction:

```text
apps
  ↓
@sugu/i18n
  ↓ optional identifier imports
@sugu/contracts / @sugu/domain
```

Forbidden:

```text
@sugu/domain → @sugu/i18n
Supabase migration → French user message as business invariant
RLS policy → translated role name
```

---

## 9. Translation-key conventions

Keys describe **meaning**, not exact source-language wording.

Recommended style:

```text
common.actions.save
common.actions.cancel
sales.checkout.complete
sales.receipt.reprint
inventory.stock.low
payments.status.pending
customers.credit.balance
errors.INSUFFICIENT_STOCK
errors.PERMISSION_DENIED
commerce.checkout.deliveryAddress
```

Avoid:

```text
saveButtonText
clickHereNow
stockFaibleFrench
phrase_001
```

### Key stability

Changing French wording does not require changing a stable semantic key.

### Domain errors

Canonical command/API errors remain machine codes such as:

```text
INSUFFICIENT_STOCK
ORDER_STATE_CONFLICT
PERMISSION_DENIED
```

The presentation layer maps them to:

```text
errors.INSUFFICIENT_STOCK
errors.ORDER_STATE_CONFLICT
errors.PERMISSION_DENIED
```

Never branch business logic on translated text.

---

## 10. No string concatenation rule

Do not build human sentences from translated fragments.

Bad:

```text
"Vous avez " + count + " produits"
```

Use interpolation/pluralization:

```text
inventory.productCount
```

with count passed to the localization engine.

The same rule applies to:

- pluralization
- gender/context where needed
- dates embedded in sentences
- amount messages
- customer names inside notifications
- order status messages

---

## 11. Locale selection and persistence

### Back-office authenticated users

Selection precedence:

1. explicit user `profiles.preferred_locale`
2. merchant `merchants.default_locale`
3. device/system preferred locale when supported
4. `fr-ML`

User selection persists across sessions.

A user belonging to multiple merchants keeps the personal preference unless a later requirement introduces merchant-specific user locale overrides.

### Public Sugu Commerce

Selection precedence:

1. explicit language selection stored in safe browser persistence/cookie
2. recognized locale in URL/request context if localized routing is enabled
3. known `customers.preferred_locale` after customer identity is confidently resolved
4. merchant storefront default locale
5. supported browser language
6. `fr-ML`

Do not leak customer identity merely to select language.

### Merchant settings

Merchant settings include:

```text
default_locale = fr-ML
```

This setting controls default merchant-facing/customer-facing presentation only. It does not alter historical transaction amounts or timestamps.

---

## 12. Data-model requirements

Canonical fields:

### `profiles`

```text
preferred_locale text nullable
```

Use a CHECK/validated application contract limiting ordinary values to supported locale identifiers. Preserve an extension path so adding a locale does not require unsafe free-form behavior.

### `merchants`

```text
default_locale text not null default 'fr-ML'
```

### `customers`

P1/customer-language support:

```text
preferred_locale text nullable
```

This may be set by explicit storefront/customer choice, staff action, or trusted conversation preference logic. Do not infer a sensitive identity attribute from language choice.

### Messaging/template records

Transactional/marketing template configuration stores a locale identifier alongside provider-template identity so the system can select the correct approved template variant.

### Audit logs

Audit logs store stable action codes and structured data. Localize their display at read time; do not store only translated prose as the audit truth.

---

## 13. Formatting policy

### Money

Financial storage rules remain unchanged: amounts are integer minor units/canonical integer money values per `21_PRICING_TAXES_DISCOUNTS_RECEIPTS.md`.

Display using locale-aware number/currency formatting.

For XOF, the UI should normally show no fractional digits unless a future currency/domain policy explicitly requires otherwise.

Never parse localized display strings as authoritative monetary values.

### Quantities

Inventory quantities may be decimal. Format for the locale but preserve canonical numeric precision in commands/state.

### Dates and times

- store timestamps in database-safe canonical form (`timestamptz` where appropriate)
- calculate report boundaries using merchant timezone rules
- render according to selected locale
- do not store a localized formatted timestamp as the authoritative transaction time

### Phone numbers/order numbers/barcodes

Do not localize machine identifiers in ways that break copying/scanning/reference behavior.

### CSV/export data

Machine-oriented exports use documented stable headers/schema when integrations depend on them. Human-oriented exports may expose localized display headings only when explicitly selected. Do not silently change import/export contracts when the UI language changes.

---

## 14. Merchant-authored content

Localization of system UI is distinct from translation of merchant content.

MVP product/category names/descriptions are merchant-authored canonical content and are **not automatically translated**.

Do not:

- silently machine-translate product descriptions
- rewrite merchant-entered customer notes
- translate SKUs/barcodes/references
- mutate stored content merely because the UI language changed

Future multilingual catalog support may add explicit translation records such as localized product/category descriptions. That requires a separate data-model/product decision and must not overload system translation files.

---

## 15. Notifications and WhatsApp messaging

System-generated messages use locale-aware templates.

### Transactional selection

For customer messages, choose the template locale using:

1. explicit customer preference when known
2. storefront/order locale captured at checkout where appropriate
3. merchant default locale
4. `fr-ML`

Persist enough message metadata to explain which locale/template was selected.

### Provider templates

WhatsApp/provider-approved templates may be language-specific. Provider template IDs/names are configuration, not hardcoded UI strings.

A missing requested-language provider template may fall back to the merchant/default French template only when product/provider policy allows it. The fallback must be observable in logs/diagnostics.

### Marketing

Campaign eligibility/consent is independent from language. Never send promotional content merely because a localized template exists.

---

## 16. Receipts and customer documents

Receipts preserve immutable transaction facts but can render labels in the requested supported locale.

Rules:

- transaction amount/tax/discount snapshots remain unchanged
- receipt number remains unchanged
- locale affects presentation labels, date/number formatting and optional explanatory copy
- reprinting in another locale does not alter the original order
- if a legally required label must remain in a specific language, that legal rule overrides ordinary presentation choice

French receipt coverage is MVP. Bambara receipt presentation is P1 unless a pilot/merchant requirement promotes it earlier.

---

## 17. Offline requirements

Sugu Business Mobile and Desktop must not depend on online translation fetching for core POS/inventory/cash workflows.

Production language resources for supported offline workflows are bundled in the application package.

If optional remote translation delivery is introduced later:

- bundled resources remain a safe fallback
- resource updates are versioned
- translation fetch failures never block completing a sale
- translation content cannot execute code
- integrity/caching rules are documented

---

## 18. Accessibility and layout resilience

Localization testing includes UI resilience, not only dictionary coverage.

Requirements:

- buttons/labels tolerate longer translations
- avoid fixed-width containers that assume French length
- text may wrap without hiding critical controls
- tables expose tooltips/detail views when labels are constrained
- touch targets remain accessible after translated text expands
- no important meaning depends only on iconography or color
- screen-reader/accessibility labels are localized
- keyboard shortcuts display appropriately on desktop

Bambara Latin-script characters used in real translations must render correctly with the chosen fonts. Do not ship a font subset that drops required glyphs.

---

## 19. Testing strategy

### Static/resource checks

CI must validate:

- required `fr-ML` keys exist
- duplicate/malformed resources fail
- unsupported locale identifiers fail configuration validation
- interpolation variables match expected contracts where tooling permits
- no accidental empty production strings

### Missing-key behavior

Development/test:

- make missing keys highly visible
- optionally fail targeted tests for critical namespaces

Production:

- fall back to `fr-ML`
- do not expose raw internal stack traces
- capture missing-key telemetry without recording sensitive customer data

### Pseudo-localization

Use a QA pseudo-locale or transformation to detect:

- hardcoded strings
- clipping/overflow
- concatenated phrases
- components that fail with longer copy

Pseudo-locale is not exposed to ordinary production users.

### Automated UI coverage

At minimum, test critical flows in `fr-ML`:

- sign-in/onboarding
- POS/cart/checkout
- inventory adjustment/count
- payment/refund
- customer credit
- cash open/close
- Sugu Commerce cart/checkout/status
- desktop printing/receipt preview

Once `bm-ML` is promoted to supported P1, run the same critical-flow smoke set in Bambara.

---

## 20. Translation quality workflow

Code-generation agents may create **translation keys and French placeholder copy** when implementing requirements, but must not claim an unreviewed machine translation is production-quality Bambara.

Bambara production release requires human review.

Recommended workflow:

1. engineer/agent adds semantic key
2. French source copy reviewed in product context
3. translation resource sent for Bambara translation/review
4. reviewer checks terminology in actual UI context
5. automated resource tests pass
6. localized critical-flow QA passes

Maintain a glossary for recurring retail/business terms when Bambara translation work begins.

---

## 21. Translation ownership and security

Translations are code/content assets and follow review controls.

Do not place:

- secrets
- access tokens
- customer PII
- provider credentials
- private support notes

inside localization resources.

Interpolation values from users/customers remain data and must be safely escaped/rendered according to platform rules.

Do not use localization HTML/markup features to bypass normal XSS/rendering security policies.

---

## 22. Feature priority

### MVP

- Sugu brand/product naming in application metadata and UI
- `@sugu/*` workspace namespace
- `@sugu/i18n` package
- `fr-ML` complete production UI
- locale-aware date/number/money formatting
- user/merchant locale fields and fallback behavior
- no hardcoded user-facing strings in critical flows
- offline bundled French resources
- translation-resource tests
- pseudo-localization tooling/checks

### P1

- full `bm-ML` human-reviewed translation
- Bambara language selector exposed across supported surfaces
- customer preferred locale
- Bambara transactional messaging/template variants
- Bambara critical-flow QA
- Bambara receipt/customer-document presentation where supported

### P2

- English user-facing locale
- additional regional languages/markets
- multilingual merchant catalog content
- advanced localization management platform integration if scale requires it

---

## 23. Milestone-0 acceptance criteria

Milestone 0 is not complete until:

- canonical repo/workspace names use Sugu naming
- `packages/i18n` exists
- `fr-ML` and supported-locale contracts are defined
- all three applications can initialize localization without business-domain coupling
- locale selection/fallback logic has unit tests
- formatting helpers have tests for XOF, dates and quantities
- lint/code-review rules discourage hardcoded production UI strings in critical application code
- missing-key behavior is defined
- translation resource validation runs in root CI/Turborepo tasks
- mobile/desktop can render bundled French translations offline
- documentation/AGENTS reference this file

Bambara translation coverage itself is not required to close Milestone 0; architectural readiness is.

---

## 24. Agent rules

Coding agents must:

1. use **Sugu**, **Sugu OS**, **Sugu Business**, and **Sugu Commerce** according to the brand hierarchy
2. use `sugu-os` and `@sugu/*` for new canonical repository/workspace naming
3. never hardcode important production-facing strings when a translation key belongs in `@sugu/i18n`
4. never put localized strings into domain state machines or permission checks
5. map canonical errors to translation keys at presentation boundaries
6. preserve locale-aware formatting and canonical numeric/date storage separation
7. add translation keys/resources/tests in the same change as a new user-facing feature
8. update all supported namespaces when renaming/removing a key
9. never claim Bambara support is complete until the P1 translation/review gate passes
10. update `PROGRESS.md`/`CHANGELOG.md` when localization infrastructure or supported-locale scope changes

---

## 25. Completion definition

Localization architecture is complete when every implemented user-facing feature has:

- semantic translation keys
- complete French launch copy
- formatting behavior
- error/empty/loading-state copy
- accessibility labels where applicable
- offline behavior where the feature works offline
- tests preventing silent missing keys in critical paths
- Bambara resource placeholders/translation workflow when P1 scope applies

A feature is **not complete** merely because its business logic works in English/French hardcoded strings.

## Orange Money localization

French MVP resources include Orange Money initiation, OTP/action guidance, processing/delayed confirmation, success, failure, expiry and retry messages. Sugu-owned wording uses `@sugu/i18n`; Orange-mandated brand/legal copy follows the current Orange integration agreement. Never translate or display customer secret codes/OTP beyond the provider-approved guidance. See `29_ORANGE_MONEY_API_INTEGRATION.md`.
