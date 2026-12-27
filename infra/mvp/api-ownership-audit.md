# Portal API ownership audit

Status: implementation inventory; no production API or infrastructure changes.

## Agreed scope

Dynamics CRM remains the business system for communities, properties, units, residents, resident documents and every process managed there. Resident files are handled inside CRM. This Portal work does not implement Dataverse, a Dynamics API adapter, direct SharePoint access, document storage, or a duplicate CRM workflow.

The only Portal-native business scope is common-area management and reservations. PostgreSQL may store the operational records needed for facilities, availability, bookings, time blocks, conflict checks and reservation history. Minimal technical audit data is permitted.

## Current API inventory

| Existing route/data area | Target ownership | Current implementation status |
|---|---|---|
| `/memberships`, `portal_tenants`, `portal_user_tenant_memberships` | CRM-owned identity, community scope and roles | Local prototype; not production-authoritative |
| `/cases`, `portal_cases`, case status history | Dynamics CRM | Local prototype; outside Portal scope |
| `/announcements` | Dynamics CRM | Local prototype; outside Portal scope |
| `/proposals` | Dynamics CRM | Local prototype; outside Portal scope |
| `/votes`, ballots and options | Dynamics CRM unless CRM process owner confirms otherwise | Local prototype; outside Portal scope |
| `/bookings`, `portal_bookings` | Portal / PostgreSQL | In-scope operational functionality |
| `/facility-blocks`, `portal_facility_blocks` | Portal / PostgreSQL | In-scope operational functionality |
| Resident documents and file links | Dynamics CRM; existing CRM-managed file handling | No Portal document API or SharePoint integration |

## Safety findings

1. The current booking and facility-block routes authorize requests using local PostgreSQL membership records. That is not an acceptable production authority because community membership and roles are CRM-managed.
2. The current API exposes local cases, announcements, proposals and voting endpoints. These are prototype scaffolding and must not be used as production workflows.
3. Do not solve the authorization gap by adding a local copy of CRM memberships or resident data.
4. Do not delete prototype tables or data as part of this audit. Retirement requires a separately reviewed migration and data-retention decision.
5. Keep the existing Cognito token validation as authentication only. It does not establish community membership or business role.
6. No Dynamics/Dataverse API work, CRM configuration changes, direct SharePoint access, AWS deployment or production traffic changes are part of this work.

## Work that can proceed without CRM API integration

- Improve the common-area and reservation domain model and its validation.
- Strengthen PostgreSQL overlap, isolation and transaction tests.
- Improve booking and facility-block UI and API behavior without claiming production authorization is complete.
- Clearly isolate or disable CRM-owned prototype modules in the Portal UI/API.
- Keep production deployment blocked until a supported authorization hand-off is agreed with the CRM owner. This gate does not require implementing a Dataverse API in this workstream.

## Release status

The current MVP is not production-ready. In particular, its local membership authorization must not be represented as CRM-authoritative. The audit is documentation only and does not change runtime behavior.
