# Dynamics CRM boundary for Portal MVP

Status: agreed product scope. Dynamics CRM remains the authoritative source for CRM-owned data, memberships, roles and module configuration. The read-only Dataverse integration is not yet implemented and is a required activation gate; no Portal-side CRM writes are authorized.

## System ownership

The Portal and Dynamics CRM have a split ownership model.

**Portal-owned functions (full management in Portal):**
- Common areas and facilities, including their configuration and operational management.
- Availability, calendars, schedules and time blocks.
- Reservations/bookings, including creation and lifecycle management.
- Reservation approval and cancellation.
- Reservation status and operational history.

These functions are not available in CRM and must not be described as CRM-managed or read-only in the Portal.

**CRM-owned functions (CRM remains the management system):**
- Communities, buildings, properties, apartments/units, residents, owners and contacts.
- Cases, announcements, proposals, voting and other existing CRM workflows.
- Resident document records and files, managed from within Dynamics CRM using its existing document handling.
- All other property-management processes not explicitly assigned to the Portal above.

The Portal may display authorized CRM-owned information, but it must not create, edit, delete, approve, reject, cancel or otherwise manage CRM-owned records.

## Explicitly out of scope

- Dataverse Web API, metadata discovery and a Dynamics adapter in this phase.
- Direct SharePoint API access or file handling.
- Portal-native document management.
- Moving Portal-owned common-area, calendar or reservation operations into CRM.
- Duplicating CRM-owned business records, memberships, roles or workflow state in Portal storage.
- Any Portal-side write operation against CRM-owned records.

No Dynamics or SharePoint configuration changes are authorized by this scope decision.

## Presentation and access

Cognito may authenticate a Portal user, but authentication alone does not establish community membership or business permissions. Portal-owned operations require server-side authorization and tenant/community isolation. Any future CRM display integration must respect access decisions made by the existing CRM security model.

Until the approved CRM presentation/read integration is available, the Portal must not claim to show live CRM data. CRM-owned demo/sample data must be clearly identified and must not accept operational changes.

## Current prototype correction

The current MVP contains local prototype routes/tables for memberships, cases, announcements, proposals, votes, bookings and facility blocks.

- Portal booking, availability and facility operations are in the correct ownership domain, but the current implementation must be audited for completeness, authorization, common-area modelling and auditability.
- Local membership, case, announcement, proposal and voting records are not authoritative CRM records and must not be presented as such.
- Preserve every existing CRM-related API endpoint, DTO and frontend client contract. Do not delete, rename, disable or alter these contracts unless explicitly requested. Keeping a compatibility contract does not make its local prototype data authoritative CRM data, and does not authorize a new Dataverse integration.
- Do not blindly drop existing tables or data. Retain/refine Portal-owned reservation data; any future treatment of CRM-owned prototype data requires a separately reviewed migration and must not remove the existing API contracts.

## Release gate

- Portal fully manages common areas, facilities, availability, calendars and reservations, including approval and cancellation.
- Portal only displays CRM-owned communities, residents, units, documents and other CRM workflows.
- Resident files remain managed inside Dynamics CRM.
- No Dataverse API or direct SharePoint integration is introduced in this phase.
- PostgreSQL is used only for Portal-owned operational domains, not as a shadow CRM.
- No AWS provisioning, production routing change or deployment occurs without separate approval.
