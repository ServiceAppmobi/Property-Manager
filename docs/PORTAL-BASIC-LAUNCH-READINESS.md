# Portal Manager — Basic launch readiness

Status date: 2026-12-31  
Repository: `ServiceAppmobi/Property-Manager`  
Working branch: `work/portal-premium-blue-shell`  
Pull request: #6 (Draft; base `feature/portal-premium-blue-refresh`)

## Release decision

**NOT READY for production activation.** The current work is a development slice. Do not switch the production Portal entry point to the Cognito PortalGate and do not deploy this branch until the identity/membership boundary, billing lifecycle, and complete API/UI contract have been implemented and verified.

The public site root and existing production Portal runtime must remain unchanged. No mobile app, mobile backend, Stripe mobile integration, AI Receptionist, or production infrastructure changes are included in this work.

## Verified in repository

- Portal API validates Cognito JWT issuer, access-token use, and configured app client ID.
- Reservation migration 013 defines 10 reservation modules and tenant-scoped resource/settings tables with forced RLS.
- Reservation module catalog and module settings/resources read endpoints exist.
- Reservation module settings writes are restricted to local Portal roles `manager` and `board`.
- Frontend reservation client includes methods for resource creation/update, availability, reservation create/reschedule/decisions, and availability blocks.
- The API currently implements only context, module catalog, resource list, and module settings endpoints in `ReservationModuleEndpoints.cs`. The remaining methods expected by the frontend client are not implemented there yet.
- API CI, Web CI, and Portal Premium Blue workflow all passed for commit `09f540a1304cf450f60a0bc3e70123cddaa23523`. API CI includes .NET build, PostgreSQL RLS isolation tests, schema migration tests, and runtime-role tests.
- The active production UI entry point remains the legacy CRM-cookie shell. Cognito PortalGate is not the active runtime.

## Confirmed Basic trial behavior (31 December 2026)

- Trial starts automatically from the trusted Dynamics CRM community creation timestamp and lasts 30 days.
- No card or payment method is required to start or use the trial.
- Show a warning popup at seven days remaining and a final warning at one day remaining, with the exact expiry timestamp and a card-payment action.
- When the trial expires without a Stripe-confirmed active paid subscription, suspend all Portal business functions. Keep only billing/payment, invoice history, session recovery and support available.
- A successful browser redirect from Stripe is not proof of payment; restore access only after a verified webhook/reconciliation.
- Preserve community data during suspension.

The frontend warning UI and a pure backend trial policy are implemented in draft PRs. End-to-end operation is still blocked because the authenticated billing-status and Checkout routes, CRM session/tenant authorization, Stripe subscription creation, signed webhook processing and server-side billing-only enforcement are not yet implemented.

## Critical blockers before Basic launch

### 1. Identity and CRM authorization — BLOCKER

- API membership authorization currently reads `portal_user_tenant_memberships` by Cognito `sub`.
- There is no implemented operator-verified Cognito-subject to Dynamics CRM Contact GUID mapping.
- There is no live Dynamics CRM membership/community authorization check in the reservation endpoint context.
- The current context endpoint reports `source: local-portal-membership`; it must not be interpreted as CRM verification.
- Do not enable production access or use email/phone matching as a substitute.
- Implement and test the verified identity-link table and live CRM membership lookup, including revoked/expired membership and cross-tenant denial.

### 2. Stripe Billing — BLOCKER

- The live Hexagon DSD Stripe account contains the Portal Manager country/plan catalogue. Singapore and Hong Kong products and recurring prices were created on 2026-12-31 (details below).
- No Portal subscription checkout/session creation, tenant-to-customer/subscription persistence, signed webhook handler, idempotent event processing, entitlement synchronization, payment-failure handling, cancellation, or subscription status reconciliation was found in this repository.
- Basic's 30-day trial must be applied at subscription creation when the community is created in Dynamics CRM. The active recurring prices themselves have no trial_period_days; this is expected to be configured on the subscription/Checkout flow.
- Before enabling paid subscriptions, confirm whether trial signup requires a payment method and verify tax behavior/registrations for each selling country. Current added prices match the existing catalogue's `tax_behavior=exclusive` and `txcd_10103001`; this is not proof of tax registration or compliance.
- Do not create real customer subscriptions or make charges during development.

### 3. Basic entitlements and CRM package availability — BLOCKER

- No implementation for the CRM country availability fields was found in this repository:
  - Basic: `new_basic2`
  - Pro: `new_profesional2`
  - Enterprise: `new_enterprise2`
- The Portal must read these values from Dynamics CRM. Yes/Tak allows selection/change/use; No/Nie leaves the package visible but blocks selection/change and its features.
- Implement Basic feature entitlement checks on the server, not only in the UI.
- Basic launch policy to preserve: 30-day trial from CRM community creation; unlimited residents; 250 MB document storage; email and in-app notifications; announcements and documents; service requests/orders; basic calendars/reservations. SMS/WhatsApp catalogue pricing is separate and must not be altered by this subscription work.
- Pro/Enterprise upgrade rules and country/unit-based price calculation must use actual active Stripe Prices; no hardcoded price IDs or amounts.

### 4. Reservation API/UI contract — BLOCKER

- Migration 013 contains the normalized module/resource schema.
- The current API endpoint file implements only a subset of the client contract. Missing API operations include resource create/update, availability calendar, reservation list/create/reschedule/approve/reject/cancel/complete, and availability-block create/delete.
- Implement all operations against the actual migration 013 schema, with server-side role checks, idempotency, transaction-safe overlap prevention, operating-hours/lead-time/cancellation rules, and forced-RLS coverage.
- Existing legacy facility-key records must not be guessed or bulk-remapped to normalized resources.
- Resident self-service remains blocked until resident-to-Cognito identity and community membership are verified.

### 5. Portal integration and notifications — BLOCKER

- A trusted bridge from the active legacy CRM-cookie session to Cognito has not been implemented or verified. Do not switch the active entry point to PortalGate.
- CRM-owned records (communities, contacts, membership, permissions) remain in Dynamics CRM.
- Reservation calendars, availability, resources, bookings, and reservation history remain in dedicated Portal PostgreSQL, not Dynamics CRM.
- Notification outbox worker is not ready. Do not enable outbound notifications from this unfinished path.
- Confirm the Basic storage quota is enforced server-side and measured against actual stored bytes, not just displayed in the UI.

## Live Stripe catalogue additions — Hexagon DSD Ltd

Account: Hexagon DSD Ltd  
Mode: Live  
Product family: `portal_manager_subscription`  
Billing basis: `per_property_no_minimum`  
Recurring interval: monthly, licensed quantity  
Tax behavior: exclusive  
FX date stored in metadata: 2026-12-31

The base USD unit prices follow the existing Portal catalogue: Basic USD 0.79, Pro USD 1.49, Enterprise USD 2.49. Local amounts are converted using the indicative USD market FX rate and rounded to two decimal places.

| Country | Plan | Local unit price / property / month | Product ID | Price ID | Lookup key |
|---|---|---:|---|---|---|
| Singapore (SGD) | Basic | SGD 1.03 | `prod_VuXCbOWGS1o7gS` | `price_1Usi9TFIDTk8pH4CMYDA7R6D` | `portal_manager_sg_basic_per_unit_monthly_v1` |
| Singapore (SGD) | Pro | SGD 1.94 | `prod_VuXCRFxHN9A0zk` | `price_1Usi9VFIDTk8pH4Ci9AYo6XK` | `portal_manager_sg_pro_per_unit_monthly_v1` |
| Singapore (SGD) | Enterprise | SGD 3.24 | `prod_VuXDvfhAEqtpWD` | `price_1Usi9XFIDTk8pH4CjxwV2wxF` | `portal_manager_sg_enterprise_per_unit_monthly_v1` |
| Hong Kong (HKD) | Basic | HKD 6.19 | `prod_VuXDFYh2bQPOGJ` | `price_1Usi9aFIDTk8pH4CI5g0bezb` | `portal_manager_hk_basic_per_unit_monthly_v1` |
| Hong Kong (HKD) | Pro | HKD 11.68 | `prod_VuXDmE966Y98eo` | `price_1Usi9bFIDTk8pH4C2wUMyFEF` | `portal_manager_hk_pro_per_unit_monthly_v1` |
| Hong Kong (HKD) | Enterprise | HKD 19.52 | `prod_VuXDcOsc8hTCjx` | `price_1Usi9dFIDTk8pH4CkO20iesh` | `portal_manager_hk_enterprise_per_unit_monthly_v1` |

These are six active LIVE products and six active LIVE recurring prices. They are per-property prices; do not silently reinterpret quantity as apartment count until the Portal pricing contract and community/unit model are reconciled.

## Required release gates

1. Verified Cognito-to-CRM identity link and live CRM membership authorization.
2. Country package availability flags read from Dynamics CRM and enforced server-side.
3. Subscription checkout and 30-day Basic trial behavior implemented and tested.
4. Signed, idempotent Stripe webhook lifecycle and persisted tenant billing state.
5. Active country/plan price resolution and verified apartment/property quantity calculation.
6. Basic entitlements and 250 MB storage enforcement.
7. Complete reservation API contract and PostgreSQL integration tests.
8. Safe integration with the existing Portal login/runtime; no production cutover until the bridge is verified.
9. Notification outbox worker and delivery channels verified before notifications are enabled.
10. End-to-end test in Stripe test mode, CRM test tenant, and isolated Portal database; then an explicit production release approval.

## CI evidence

For commit `09f540a1304cf450f60a0bc3e70123cddaa23523`:
- Portal API CI run `52957492695`: success; .NET build, PostgreSQL RLS isolation, schema migration/runtime-role tests all passed.
- Portal Web CI run `52957492730`: success; dependencies installed and UI build passed.
- Portal Premium Blue Refresh CI run `52957486379`: success; UI build passed.

CI success confirms compilation and the listed automated tests only. It does not confirm CRM, Stripe subscription lifecycle, production identity, or end-to-end Portal readiness.
