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
| `/cases`, `portal_cases`, case status history | Dynamics CRM | Legacy prototype tables remain; Existing API contracts retained; CRM read synchronization remains a separate future integration |
| `/announcements` | Dynamics CRM | Legacy prototype tables remain; CRM routes retained; Portal endpoints added alongside existing routes; display only after future CRM read integration |
| `/proposals` | Dynamics CRM | Legacy prototype tables remain; CRM routes retained; Portal endpoints added alongside existing routes; display only after future CRM read integration |
| `/votes`, ballots and options | Dynamics CRM | Legacy prototype tables remain; CRM routes retained; Portal endpoints added alongside existing routes; display only after future CRM read integration |
| `/bookings`, `portal_bookings` | Portal | Create/list/status lifecycle plus transactional, append-only status history and authorized history endpoint; continue hardening |
| `/facility-blocks`, `portal_facility_blocks` | Portal | Implemented first slice: create/list/delete time blocks; continue hardening |
| Common-area/facility inventory and configuration | Portal | First slice implemented: tenant-scoped list/create/update/deactivate API and manager/board UI; name, description, capacity and reservation-approval policy. Further operational settings remain to be specified. |
| Reservation calendars, approvals, cancellations and audit history | Portal | First slice implemented: create/list bookings, approve/reject/cancel, overlap checks, capacity enforcement and seven-day calendar UI. Transactional audit history is implemented with tenant RLS and a resident/manager-authorized history view; calendar/time-zone configuration still requires verification. |
| Resident documents and file links | Dynamics CRM | No Portal document API or SharePoint integration |

## Safety and completeness findings

1. Booking and facility-block writes are not inherently out of scope; they are required Portal-owned capabilities. Their current implementation still needs a completeness/security audit.
2. The current schema/API must be checked for common-area inventory/configuration, calendar views, reservation lifecycle, approval/cancellation rules, concurrency/overlap checks and audit history.
3. Existing case, announcement, proposal and voting API routes, DTOs and frontend client contracts are compatibility surface and must remain intact. Their local prototype records are not authoritative CRM data; do not present them as live CRM workflows or introduce additional CRM write behavior while Dataverse integration is deferred.
4. Local membership rows must not be used as proof of CRM business authorization. Portal-owned operations need an explicit, server-enforced access model.
5. Do not copy CRM-owned business records into PostgreSQL as authoritative local workflows.
6. Do not delete prototype tables or data without a reviewed migration and retention decision.
7. No Dataverse API, CRM configuration changes, direct SharePoint access, AWS deployment or production traffic changes are part of this phase.

## Work that can proceed

- Keep and complete Portal-owned common-area, facility, availability, calendar and reservation workflows.
- Verify create/manage/approve/cancel behavior, role boundaries, overlap protection, concurrency and audit history.
- Preserve all existing CRM-related API routes and client contracts. Keep CRM-owned prototype data clearly separate from live CRM workflows; do not add new CRM integration or alter these contracts in this phase.
- Keep CRM-owned sample/demo data clearly marked as non-live.
- Prepare a future read-only CRM display contract without guessing CRM table or field names.

## Release status

The current branch now has a first functional Portal-owned slice for common areas, bookings, approval/cancellation, a seven-day calendar and facility blocks. Existing CRM API routes and client contracts are retained. This is not production-ready: complete common-area settings, calendar/time-zone rules, access provisioning and end-to-end authorization still require work and verification. No production runtime has been changed or deployed.
