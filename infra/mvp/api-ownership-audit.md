# Portal API ownership audit

Status: implementation inventory against the confirmed read-only Portal scope. No production API or infrastructure changes.

## Agreed scope

Dynamics CRM is the sole system of record and management interface for all property-management processes, including communities, properties, units, residents, documents, common areas, facilities, reservations, availability, approvals, statuses and history.

The Portal is read-only presentation. It displays authorized CRM information and does not create, edit, delete, approve, reject, cancel or otherwise manage any business record. This includes common-area and reservation functions. Resident files continue to be managed inside CRM; no Portal document module or direct SharePoint integration is required.

Dataverse/API integration is deferred. Do not invent a local substitute or treat prototype data as live CRM data.

## Current API inventory

| Existing route/data area | Confirmed target | Current implementation |
|---|---|---|
| `/memberships`, `portal_tenants`, `portal_user_tenant_memberships` | Display authorized CRM context only; CRM owns membership and roles | Local prototype; not authoritative |
| `/cases`, `portal_cases`, case status history | Read-only CRM presentation | Local CRUD/status writes; out of scope |
| `/announcements` | Read-only CRM presentation | Local create/publish writes; out of scope |
| `/proposals` | Read-only CRM presentation | Local create writes; out of scope |
| `/votes`, ballots and options | Read-only CRM presentation | Local poll/ballot writes; out of scope |
| `/bookings`, `portal_bookings` | Read-only CRM presentation | Local booking create/status writes; out of scope |
| `/facility-blocks`, `portal_facility_blocks` | Read-only CRM presentation | Local closure writes; out of scope |
| Resident documents and file links | Display only through approved CRM-managed presentation, if required | No Portal document API or SharePoint integration |

## Safety findings

1. Current API routes perform business writes in PostgreSQL, including bookings, booking decisions and facility closures. These operations contradict the confirmed read-only scope.
2. Current local membership records are not an authority for CRM-managed community access or roles.
3. Local cases, announcements, proposals, polls and ballots are prototype scaffolding, not production workflows.
4. Do not replace CRM with local PostgreSQL tables or duplicate CRM data to keep the prototype operational.
5. Do not delete prototype tables or data without a reviewed migration and retention decision.
6. No Dataverse API, CRM configuration changes, direct SharePoint access, AWS deployment or production traffic changes are part of this phase.

## Work that can proceed

- Refactor Portal screens to read-only presentation: remove/disable create, edit, delete, approve, reject, cancel, publish, vote and booking-management actions.
- Remove local business write calls from the frontend.
- Identify and isolate prototype API write endpoints so they cannot be exposed as production functionality.
- Keep sample/demo data clearly marked as non-live.
- Prepare a future read-only data contract without guessing CRM table or field names.
- Preserve the existing CRM-managed user experience for all business changes.

## Release status

The current code is not aligned with the agreed read-only scope and is not production-ready. This audit is documentation only; runtime behavior has not yet been changed.
