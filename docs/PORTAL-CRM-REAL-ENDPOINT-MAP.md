# Portal CRM endpoint map — verified production contract

Date: 2026-12-30

This document separates endpoints observed in the currently deployed `portal-amplify/assets/portal-crud.js` from capabilities that still need a backend contract. It is not a statement that production has been migrated.

## Verified production routes

| Route | Method | Observed contract | New Premium Blue UI |
|---|---|---|---|
| `/api/crm/my-accounts` | GET | JSON `{ accounts: [...] }`; each item has `id`, `name`, optional `phone`, `email`, `address`, `unitsCount`, `buildings` | Connected; account selector |
| `/api/crm/account-workspace?accountId=...` | GET | CRM workspace; observed collections: `account`, `buildings`, `units`, `apartments`, `basements`, `garages`, `parkings`, `contacts`, `cases`, `announcements`, `votings`, `bookings`, `payments`, `advances`, `settings` | Connected; read views and counts |
| `/api/crm/modules/contact` | POST | `{ accountId, name, phone, email, role, buildingId?, lokalId?, notes? }` | Connected; contact create |
| `/api/crm/modules/case` | POST | `{ accountId, title, description }` | Connected; case create |
| `/api/crm/modules/announcement` | POST | `{ accountId, title, body }` | Connected; announcement create |
| `/api/crm/modules/voting` | POST | `{ accountId, title, question }` | Connected; voting create |
| `/api/crm/modules/booking` | POST | `{ accountId, amenity, slot, resident, status }` | Connected; Pool/Gym booking create |
| `/api/crm/modules/settings` | POST | `{ accountId, accountName, phone, email, plan, currency, settingsJson }`; old helper treats success only when response JSON has `ok: true` | Connected; CRM account settings |
| `/api/auth/logout` | POST | Same-origin session logout | Connected |
| `/api/portal/account-state?accountId=...` | GET | JSON `{ entries: { [key]: string } }`; old helper restores only when the account-scoped profile-preferences sentinel is absent, then writes string values under `acct::<accountId>::<key>` | Adapter available; automatic restoration remains pending until account-state migration is tested against authenticated production data |
| `/api/portal/account-state` | POST | `{ accountId, entries }`; old helper gathers the selected account's `acct::<accountId>::*` local-storage entries and debounces sync after `serviceapp:account-state-dirty` | Adapter available; no new UI writes until storage compatibility and server-side account authorization are verified |
| `/api/billing/catalog?currency=...` | GET | Live billing catalogue in existing portal backend | Not yet surfaced in UI |
| `/api/billing/usage?accountId=...` | GET | Usage for account | Not yet surfaced in UI |
| `/api/crm/me/photo` | GET | Authenticated user's CRM photo | Connected in Premium Blue header; image failure hides the photo and leaves the ServiceApp mark visible |
| `/api/twilio/sms` | POST | `{ to, body }`; old helper records usage separately | Not wired; requires explicit send workflow and cost controls |

The separate `/api/crm/accounts` and `/api/crm/contacts` routes return broader CRM collections and are used by the old administrative helper. They are intentionally not used as tenant account selectors or tenant contact sources. The tenant selector uses `my-accounts`; tenant records use the selected account's workspace.

## Implemented in the Premium Blue branch

- Existing same-origin portal session hint and server session requests; a 401 clears the hint and returns to the existing login.
- Assigned-account list and remembered account ID.
- Workspace reload on account switch, with request sequencing so a slow response for the previous account cannot overwrite the newly selected account.
- Workspace views for dashboard, buildings, apartments, contacts, cases, announcements, voting, Pool/Gym bookings, finance payments, advances and CRM settings.
- Writes only to the six observed CRM module endpoints above.
- Contact creation now also forwards optional `buildingId`, apartment `lokalId` (only when the selected CRM unit is typed `Mieszkanie`), and notes, matching the payload used by the production helper. Building choices fall back to the assigned account's building list, and free-text unit details remain available when CRM returns no unit list.
- CRM settings save is considered successful only when the server returns `{ ok: true }`.
- Authenticated CRM profile photo is displayed in the Premium Blue header through the existing same-origin `/api/crm/me/photo` route.
- The new shell has a read-only `Cennik i wykorzystanie` view using the existing `/api/billing/catalog` and selected-account `/api/billing/usage` endpoints. It displays only server-returned rows; it does not use the legacy browser helper's hardcoded fallback prices, create checkout sessions, synchronize Stripe products, or record usage. It supports both the existing `plans` response and the new dedicated API's country-aware `prices` response (`countryCode`, `packageCode`, `currencyCode`, `unitAmountMinor`, `minimumAmountMinor`, `isAvailable`).
- Package, currency and enabled-module settings no longer receive invented defaults in the new shell. If CRM does not return those values, the view reports them as unavailable and does not offer a write action.

## Not yet safely implementable from verified evidence

The old Portal navigation contains additional product areas, including document/file management and signatures, calendar and videoconferences, chat, security/guest access, AI Receptionist, and service orders. The inspected CRM workspace does not return corresponding collections, and the inspected helper does not establish real write/read API contracts for those areas. The recovered demo frontend's generic records and local-only controls are not evidence of live CRM integration and must not be used as a substitute.

The dedicated `ServiceApp-Backend-Web-Admin-Console` repository now contains a separate .NET 10 API foundation with Cognito access-token validation, a trusted Cognito-subject-to-CRM-Contact identity-link resolver, a Dynamics CRM manager/board membership query, protected membership/context endpoints, fail-closed readiness checks, and a reservation API for Pool, Gym and all eight additional reservation modules. The reservation API includes module settings, resources, calendar/availability reads, availability blocks, reservation create/reschedule/approve/reject/cancel/complete, transaction-safe capacity checks and audit events. These APIs are on a Draft PR branch and are not deployed or applied to production.

The reservation routes are currently:
- `GET /api/v1/tenants/{tenantId}/reservation-modules`
- `PUT /api/v1/tenants/{tenantId}/reservation-modules/{moduleKey}/settings`
- `GET/POST /api/v1/tenants/{tenantId}/reservation-modules/{moduleKey}/resources`
- `PATCH /api/v1/tenants/{tenantId}/reservation-modules/{moduleKey}/resources/{resourceId}`
- `GET /api/v1/tenants/{tenantId}/reservation-modules/{moduleKey}/availability`
- `POST/DELETE /api/v1/tenants/{tenantId}/reservation-modules/{moduleKey}/availability-blocks`
- `GET/POST /api/v1/tenants/{tenantId}/reservations`
- `PATCH /api/v1/tenants/{tenantId}/reservations/{reservationId}`
- `POST /api/v1/tenants/{tenantId}/reservations/{reservationId}/{approve|reject|cancel|complete}`

A typed frontend client now exists at src/Portal.Web/src/api/reservationApi.ts and follows the exact route shapes above, using a Cognito access token and a tenant ID selected from the server-returned membership list. It supports module catalogue, resource create/update, module settings, calendar/availability, availability blocks, reservation create/reschedule and lifecycle actions. The Cognito membership parser was corrected to consume the backend response envelope { source, memberships: [{ tenantId }] } rather than incorrectly expecting a bare array.

An initial manager workspace component now exists at src/Portal.Web/src/auth/ReservationModulesPanel.tsx. It presents all ten backend catalogue entries (Pool, Gym and the eight mandatory additional modules), verifies tenant context before loading data, supports resource creation with explicitly entered operating hours/time zone and policy values, resource activation/deactivation, availability blocks, calendar reads and reservation decisions. It intentionally does not invent community opening hours. It does not expose resident self-service booking because no verified resident-to-Cognito identity relationship or resident authorization API exists. The component is integrated into the Cognito PortalGate, but that gate is not the active application entrypoint.

This does not yet replace the legacy Portal API. The active main.tsx still mounts LegacyPortalShell and uses the existing same-origin cookie session. The Cognito PortalGate and reservation workspace remain isolated, inactive work-in-progress until full module parity and identity cutover gates are met. No trusted session exchange exists between the legacy login and Cognito. The reservation migration is unapplied, no production identity links or runtime database grants exist, and no live CRM/database smoke test has been completed.

The document-reminder and manager-notification work remains a policy/schema foundation, not a live workflow: SharePoint/Dynamics document adapters, persistence/repository endpoints, scheduler/worker, email/SMS delivery and UI wiring remain outstanding. The manager notification / To do policy is likewise not connected to persisted events.

## Security and release constraints

- The account ID in the browser is a selector, not proof of authorization. Server-side membership validation must be verified for every endpoint before production release.
- The inspected frontend proves same-origin cookie use, but does not prove backend authorization implementation. Treat server-side membership enforcement as **not yet verified**.
- Read-only inspection of the legacy source confirms manager/community relationships through the Dynamics account primary-contact lookup and nine board-member lookups. Resident relationships are separate (`ParentCustomerId` or apartment owner/tenant lookups) and must not grant manager permissions. The old user-to-CRM Contact mapping is stored in the legacy ASP.NET Identity SQL store; it does not establish a Cognito `sub` mapping. The dedicated backend now has a tested, read-only `DynamicsCrmManagerMembershipQuery` for the ten verified manager/board lookup fields, but it is not wired to Cognito or registered as `ITenantMembershipResolver`. It still lacks a trusted Cognito-to-CRM identity bridge and per-request authorization pipeline. Detailed evidence is recorded in `CRM-IDENTITY-AND-MEMBERSHIP-EVIDENCE.md` in `ServiceApp-Backend-Web-Admin-Console`.
- Do not use global CRM list routes to bypass assigned-account membership.
- Do not create shadow copies of CRM-owned entities or use demo/sample records.
- Do not fabricate Stripe account IDs, payment success, SMS delivery, or other external side effects.
- No AWS/S3/CloudFront change or production deployment is authorized by this work.
