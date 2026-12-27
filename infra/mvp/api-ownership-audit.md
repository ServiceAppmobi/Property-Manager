# Portal API ownership audit

Status: implementation inventory against the agreed split ownership model. No production API or infrastructure changes.

## Agreed scope

The Portal fully manages **common areas, facilities, availability, calendars and reservations**, including reservation creation, approval, cancellation, status and operational history. These capabilities are not available in CRM.

Dynamics CRM remains the management system for communities, properties, units, residents, owners, contacts, cases, announcements, proposals, voting, resident documents and all other CRM-owned processes. The Portal may display authorized CRM-owned information but must not mutate it.

Dataverse/API integration is deferred. Resident documents remain managed in CRM using existing CRM document handling; no direct SharePoint integration or separate Portal document manager is in scope.

## Current API inventory

| Existing route/data area | Target ownership | Current implementation / action |
|---|---|---|
| `/memberships`, `portal_tenants`, `portal_user_tenant_memberships` | Access context must be securely established for Portal-owned operations; CRM owns CRM business roles/relationships | Local prototype; do not treat as CRM authority |
| `/cases`, `portal_cases`, case status history | Dynamics CRM | Local CRUD/status writes are out of scope; display only after future CRM read integration |
| `/announcements` | Dynamics CRM | Local create/publish writes are out of scope; display only after future CRM read integration |
| `/proposals` | Dynamics CRM | Local create writes are out of scope; display only after future CRM read integration |
| `/votes`, ballots and options | Dynamics CRM | Local poll/ballot writes are out of scope; display only after future CRM read integration |
| `/bookings`, `portal_bookings` | Portal | Retain/refine as Portal-owned reservation management |
| `/facility-blocks`, `portal_facility_blocks` | Portal | Retain/refine as Portal-owned availability/time-block management |
| Common-area/facility inventory and configuration | Portal | Ensure full Portal-owned domain model and API coverage |
| Reservation calendars, approvals, cancellations and audit history | Portal | Ensure complete Portal-owned API and UI workflows |
| Resident documents and file links | Dynamics CRM | No Portal document API or SharePoint integration |

## Safety and completeness findings

1. Booking and facility-block writes are not inherently out of scope; they are required Portal-owned capabilities. Their current implementation still needs a completeness/security audit.
2. The current schema/API must be checked for common-area inventory/configuration, calendar views, reservation lifecycle, approval/cancellation rules, concurrency/overlap checks and audit history.
3. Local case, announcement, proposal and voting writes conflict with CRM ownership and must not be exposed as Portal business workflows.
4. Local membership rows must not be used as proof of CRM business authorization. Portal-owned operations need an explicit, server-enforced access model.
5. Do not copy CRM-owned business records into PostgreSQL as authoritative local workflows.
6. Do not delete prototype tables or data without a reviewed migration and retention decision.
7. No Dataverse API, CRM configuration changes, direct SharePoint access, AWS deployment or production traffic changes are part of this phase.

## Work that can proceed

- Keep and complete Portal-owned common-area, facility, availability, calendar and reservation workflows.
- Verify create/manage/approve/cancel behavior, role boundaries, overlap protection, concurrency and audit history.
- Remove or isolate Portal write calls for CRM-owned cases, announcements, proposals and voting.
- Keep CRM-owned sample/demo data clearly marked as non-live.
- Prepare a future read-only CRM display contract without guessing CRM table or field names.

## Release status

The current implementation is not yet verified against the split ownership model and is not production-ready. This audit is documentation only; runtime behavior has not yet been changed.
