# Future Features and Extension Boundaries

Status: Roadmap guardrail, not current build scope

## 1. Purpose

This document records expected future directions so MVP architecture does not accidentally block them. Coding agents must **not** implement these merely because they are listed here. Priority authority is `10_FEATURE_PRIORITY_MATRIX.md`.

## 2. Promotions — P2

Potential promotion types:

- percentage off
- fixed amount off
- category/product promotion
- minimum basket threshold
- coupon code
- buy X get Y
- date/time window
- customer segment eligibility

Future promotion engine must snapshot applied discount rationale onto order items/order adjustments. Historical orders never recalculate when a promotion changes.

## 3. Loyalty — P2

Potential:

- points earn/redeem
- visit/order milestones
- merchant-defined reward

Use append-only loyalty ledger, not mutable point balance without history.

## 4. Advanced customer retention — P2

- cohort analysis
- repeat-purchase reminders
- customer lifecycle tags
- simple recommendations

Any automated outbound messaging still follows consent/suppression rules.

## 5. Advanced inventory — P2/Future

- lot/batch
- expiry dates
- serial numbers
- warehouse/bin locations
- inventory aging
- reorder suggestions

Do not overload current variant/SKU fields to fake these dimensions.

## 6. Advanced purchasing — P2

- supplier returns
- purchase approvals
- landed costs
- reorder proposals
- purchase price history

## 7. Advanced fulfillment — P1/P2

- delivery zones with map/geospatial validation
- courier/provider adapters
- pickup verification code
- scheduled delivery windows
- multiple shipments

Split fulfillment across branches requires a new shipment/fulfillment-child model and ADR.

## 8. Hardware — P1/P2

- camera barcode scan
- Bluetooth/USB scanners
- thermal receipt printers
- label printers
- cash drawer

Hardware integrations must have graceful fallback so core sale completion never depends on one vendor SDK.

## 9. Accounting integration — Future

Sugu OS core is not a general ledger. Future options:

- standardized exports
- accounting platform adapters
- journal projection generated from canonical commerce events

Do not retrofit double-entry semantics into unrelated tables without dedicated accounting design.

## 10. API/integrations — P2/Future

- merchant API keys/service accounts
- external e-commerce connectors
- delivery integrations
- accounting exports

Requires scoped credentials, rate limits, audit and webhook signing.

## 11. AI features — Future, constrained

Safe assistive possibilities:

- summarize sales trends
- draft product descriptions
- suggest reorder candidates
- summarize WhatsApp conversation context
- draft campaign copy

AI must not, without explicit approved rule/confirmation:

- change prices
- create/refund payments
- move stock
- approve credit
- send promotional campaigns
- delete records

AI output must be treated as suggestion unless a separately specified automation policy authorizes action.

## 12. Marketplace — Non-goal unless strategy changes

A cross-merchant consumer marketplace introduces search ranking, commissions, settlement, merchant competition, platform catalog aggregation, and new legal/operational domains. It is not an incremental extension of the current merchant storefront and requires a separate product specification.
