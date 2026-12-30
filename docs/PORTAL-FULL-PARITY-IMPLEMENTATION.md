# Full Portal replacement — functional parity implementation plan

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
