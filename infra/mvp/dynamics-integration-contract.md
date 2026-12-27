# Dynamics CRM boundary for Portal MVP

Status: agreed product scope. Dynamics/Dataverse API integration is deferred; this document does not authorize implementation.

## System ownership

Dynamics CRM is the sole system of record and the sole management interface for all property-management processes: communities, buildings, properties, apartments/units, residents/owners, relationships, documents, common areas, facilities, reservations, availability, time blocks, approvals, statuses, history and all other operational workflows.

Resident documents and files continue to be managed from within Dynamics CRM using its existing document handling. The Portal must not create a separate document/file module, direct SharePoint integration, document repository or duplicate workflow.

The Portal is a presentation channel only. It displays information and current statuses to authorized users. It does not create, edit, delete, approve, reject, cancel, schedule or otherwise manage business records or processes. This read-only rule applies equally to common-area management and reservations.

## Explicitly out of scope

- Dataverse Web API, metadata discovery and a Dynamics adapter in this phase.
- Direct SharePoint API access or file handling.
- Portal-native document management.
- Portal-owned booking, reservation, availability, facility, closure or common-area transactions.
- Local copies of CRM business data, memberships, roles or workflow state.
- Any Portal-side business-process engine or write endpoint.

No Dynamics or SharePoint configuration changes are authorized by this scope decision.

## Presentation and access

Cognito may authenticate a Portal user, but authentication alone does not establish community membership or business permissions. Any future display integration must respect access decisions made by the existing CRM security model. Do not treat browser-supplied community IDs, locally stored roles or prototype membership records as authority.

Until the approved CRM presentation/read integration is available, the Portal must not claim to show live CRM data or enable business actions. A static/prototype display must be clearly identified as such and must not accept real operational changes.

## Current prototype correction

The current MVP contains local prototype routes/tables for memberships, cases, announcements, proposals, votes, bookings and facility blocks. None of these local business records or write operations are part of the target Portal architecture. Keep them out of production use. Retire them through a reviewed code/data migration; do not blindly drop tables or data.

## Release gate

- Portal screens are read-only presentation of CRM-managed information.
- All business management and writes remain in Dynamics CRM.
- Common-area management and reservations are also managed entirely in CRM.
- Resident files remain managed inside Dynamics CRM.
- No Dataverse API or direct SharePoint integration is introduced in this phase.
- No local PostgreSQL business database is used as an alternative management system.
- No AWS provisioning, production routing change or deployment occurs without separate approval.
