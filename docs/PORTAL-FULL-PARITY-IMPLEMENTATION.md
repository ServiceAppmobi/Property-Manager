## Mandatory additional reservation modules (user-confirmed scope, 2026-12-30)

These eight modules are **new mandatory scope** for the replacement Portal. They are not represented as already-existing production modules, and their presence in this register does not claim that they have been implemented. The replacement is incomplete until each has its own user-facing module, independently addressable calendar/reservation workflow where applicable, real server-backed persistence, tenant/community scoping, role/permission checks, and tested lifecycle operations.

| Required module | Resource identity | Minimum module-specific capabilities | Calendar/reservation requirement |
|---|---|---|---|
| EV Charger | Charger / charging point | Charger inventory, connector/port, operational state, availability, reservation policy, usage/session reference where integration exists | Dedicated charger availability and reservation calendar; prevent overlapping reservations per reservable connector |
| Guest Parking | Guest parking space | Space inventory, visitor/vehicle details subject to privacy minimization, time limits, eligibility, approval and occupancy state | Dedicated parking-space calendar; enforce capacity and no overlapping allocation |
| Spa & Sauna | Spa / sauna slot or room | Configurable opening hours, slot length, capacity, cleaning/turnover buffers, house rules and approval policy | Dedicated slot calendar with capacity-aware reservations |
| Courts & Fields | Court / field | Sport/type, location, operating hours, slot duration, capacity, maintenance blocks and rules | Dedicated court/field calendar; no conflicting allocations |
| Community Hall | Hall / room | Capacity, permitted event types, setup/cleanup buffers, approval, fees only where enabled by approved policy | Dedicated hall calendar and event booking lifecycle |
| Grill & Garden | Grill / garden area | Area/equipment, capacity, hours, weather/maintenance closure controls, cleanup buffers and rules | Dedicated area calendar and capacity-aware reservations |
| Coworking | Coworking desk / room | Desk/room inventory, seat capacity, opening hours, booking duration and member eligibility | Dedicated desk/room calendar with capacity and overlap enforcement |
| Work Room | Work room / meeting room | Room capacity, equipment, opening hours, slot length, buffers and approval rules | Dedicated room calendar with capacity and overlap enforcement |

### Shared lifecycle and controls required in every module

- Create, view, edit, approve, reject, cancel and close reservations, according to the module's configured policy and actor permissions.
- Configure resource inventory, community assignment, operating hours, blackout/maintenance periods, slot length, booking horizon, lead time, cancellation deadline, capacity and per-user limits.
- Distinguish pending/requested, confirmed, rejected, cancelled and completed states; retain actor, timestamps, reason and audit history.
- Enforce server-side tenant and community membership on every read and write. Browser-provided tenant/community/resource IDs are selectors only, never authorization.
- Prevent double-booking and capacity overrun transactionally in the backend, including concurrent requests.
- Support independent module enablement and role permissions without hiding or collapsing the module into a generic undifferentiated calendar.
- Preserve Pool and Gym as separate existing modules with their own policies, calendars, operational settings and workflows. Do not replace them with one generic "amenities" screen.
- Do not use demo seeds, browser-only storage, fake confirmations or invented integrations. Resource availability and reservation state must come from the real Portal backend and its approved data sources.
- Keep CRM authoritative for CRM-owned communities and membership. Portal operational resources and reservations may be Portal-owned only where the data ownership contract explicitly assigns them to Portal; do not shadow CRM-owned entities.

### Architecture guardrails

A shared resource/reservation engine may implement common primitives, but each module must have a stable module type, its own policy/configuration, calendar route/view, permissions and validation. Shared code must not erase module-specific constraints (e.g. charger connector exclusivity, parking duration, spa capacity, court slot duration, hall setup buffers, garden cleanup, coworking seat capacity, meeting-room equipment). Use transactional overlap/capacity enforcement in the backend, not UI-only checks. Keep the existing Pool/Gym CRM integration contract intact until its server-side behavior and migration path are verified.

## Objective
Replace the legacy `/portal/` user interface with the new Premium Blue Portal while preserving every currently exposed production module, its real data source, account/tenant scoping, authorization, integrations and workflows. This is a replacement programme, not an MVP-only release.

## Verified production baseline
The deployed production JavaScript bundle was read directly from the existing S3 object `portal-amplify/assets/index-BJs1UkHr-facilities-menuorderfix-20261226.js` (1,791,249 bytes). The bundle contains the following module and workflow identifiers/labels. This is a source-string inventory, not proof that every individual action currently succeeds.

### Production module parity register

| Production area | Observed capabilities/labels | New Portal status |
|---|---|---|
| Dashboard | KPIs and operational overview | Not implemented in new UI |
| Console Settings | General/account settings, remembered profile preferences, apply-to-all | Not implemented |
| Accounts / Communities | Account/building selection, account details/status, purchased service, debt contact, accountant, account-specific settings | Not implemented |
| Contacts | Contact list, filters, resident/owner/provider records, mobile app state, SMS reminders | Not implemented |
| Calendar | Community calendar, categories and event details | Not implemented |
| File Manager | Document registry, versions, LGPD and expiring documents | Not implemented; CRM remains document authority |
| Finance / Accounting | All Finances, finance centre, monthly close, reconciliation and reports | Not implemented |
| Payment Types | Resident payment types and methods | Not implemented |
| Tenants Payments | Resident/tenant payments, methods, statuses and history | Not implemented |
| Advance Pay | Advances and overpayments | Not implemented |
| Announcements | Publishing and read statistics | CRM-owned; no live CRM presentation yet |
| Information | Community information | Not implemented |
| Videoconferences | Conference scheduling and conference chat | Not implemented |
| Pool | Full reservation calendar, opening hours, procedures, staff shifts and operational configuration | Partial: generic common-area booking only |
| Gym | Full reservation calendar, opening hours, procedures, equipment and staff shifts | Partial: generic common-area booking only |
| Chat | Conversations, cases, moderation, notes, search and SLA | Not implemented |
| Voting | Voting, quorum, assembly and minutes/protocols | CRM-owned; no live CRM presentation yet |
| Security | Guest QR, parcels, entries/exits, SOS, patrols, incidents, logs and shifts | Not implemented |
| AI Receptionist | AI receptionist settings and module access | Not implemented |
| Services / Order Service | Service orders and provider workflow | Not implemented |
| Ordered Service: Pricing | Service pricing | Not implemented |
| Signatures / Documents | Document signature workflow and archive | CRM-owned documents remain authoritative; integration not implemented |
| Mobile App Settings | Per-account mobile app settings and account-level controls | Not implemented |

### Shared platform mechanisms that must be preserved
- Existing account selection and CRM account ID scoping; no cross-account data leakage.
- Existing Dynamics CRM as authoritative source for CRM-owned accounts, buildings, units, residents, contacts, cases, announcements, proposals, voting, documents and other CRM-owned processes.
- Existing role-based visibility and server-side authorization. Client-side menu hiding is not security.
- Existing language/localization support and account-specific settings.
- Existing notification, SMS, email, calendar and external-service workflows where currently configured.
- Existing facility configuration and operating policies, Pool/Gym calendars, staff shifts, procedures and booking lifecycle.
- Existing finance/payment history and accounting/reporting workflows, with Portal property-management payment ownership kept separate from ServiceApp mobile payments.
- Existing audit/history and file/document access boundaries.

## Critical correctness findings from the deployed bundle
1. The recovered demo `src/App.tsx` is not a valid replacement: it contains local role selectors, hardcoded community/contact data, sample records and a generic `POST actions` CRUD adapter.
2. The current isolated MVP authenticates with Cognito and calls typed `/api/v1` endpoints. Production currently uses the legacy `serviceapp_auth` guard, account-scoped browser storage and the `actions` endpoint. A controlled identity/session bridge or a deliberately new login is required; simply swapping the UI would break login and data access.
3. The current MVP implements only common-area/facility booking slices. It does not have feature parity with the production module inventory above.
4. Production bundle strings include Stripe/payment configuration fields and test-looking values. The new Portal must never fabricate Stripe account IDs, expose secret keys in browser code, or imply that a payment/connection succeeded without a verified server/provider response.
5. The production module inventory includes CRM-owned domains. The Portal may present authorized CRM data and actions only where those workflows are explicitly owned by CRM; it must not create shadow CRM records in Portal PostgreSQL.
6. Existing mobile ServiceApp API, mobile SQL Server, mobile Stripe, iOS/Android, public website, DNS, CloudFront and current production AWS resources are outside this migration's change scope.

## Implementation phases

### Phase 0 — baseline and compatibility (current)
- Preserve this inventory and inspect the deployed bundle, CSS, index wrapper, account scoping and API contracts.
- Recover/identify the authoritative source for the current production bundle; the recovered demo archive is not that source.
- Build a complete screen/action/API/data-source/role matrix before replacing production routes.

### Phase 1 — new Portal shell and identity
- Keep the Premium Blue design system.
- Implement a production-ready login decision: first test whether existing session authentication can be securely bridged; otherwise prepare a new Portal login with explicit migration/invitation/reset flow.
- Resolve memberships and account access server-side. Maintain CRM account ID scoping.
- Support logout, session expiry, password recovery, MFA/challenges and account switching.
- Never grant access based on localStorage, a UI role selector or a caller-provided account ID alone.

### Phase 2 — modules and integrations
Implement and test each production module against its authoritative source. CRM-owned areas use authorized CRM-backed APIs; Portal-owned facilities/reservations use Portal APIs and Portal persistence. Do not copy CRM-owned entities into a shadow database. Payments use the correct Portal legal entity/account and verified provider products/configuration; do not reuse mobile ServiceApp payment flows.

### Phase 3 — parity and security validation
- For every module, test read/create/update/delete or state transitions as applicable, plus empty/error/loading states.
- Test each role and account boundary, including two independent tenant accounts and unauthorized direct API calls.
- Verify every button with a server/provider-backed result; remove demo fallbacks and false-success toasts.
- Test mobile/desktop responsive behavior, localization, session expiry and recovery.
- Verify audit records, documents and financial permissions.

### Phase 4 — controlled release (not authorized yet)
- Back up the entire existing `portal-amplify/` S3 prefix.
- Deploy only the Portal application assets after parity and integration tests pass.
- Do not change the public website root, existing API, mobile services, Stripe mobile flows, DNS, CloudFront behavior/origin or unrelated AWS infrastructure.
- Invalidate only `/portal*` and run production smoke tests with designated test accounts.
- Production deployment requires separate explicit approval.

## Current release decision
**Not ready for production.** Premium Blue shell compiles, but module parity, production authentication/session compatibility, CRM integration, and end-to-end authorization are not complete. PR #4 remains a draft. No production resources or files have been changed.
