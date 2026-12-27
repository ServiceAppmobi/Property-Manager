# Dynamics CRM boundary for Portal MVP

Status: agreed scope boundary. Dataverse/API integration is intentionally deferred.

## System ownership

Dynamics CRM remains the system of record and operational interface for all processes concerning communities, buildings, properties, apartments/units, residents/owners, their relationships, resident documents and other CRM-managed workflows.

Resident documents and files are managed from within Dynamics CRM. The Portal must not create a separate document/file module, direct SharePoint integration, document repository, or duplicate CRM workflow. The existing CRM-managed document and file handling remains unchanged.

The only Portal-native business domain is common-area management and reservations: facility catalogue/references needed for those operations, availability, reservation requests and decisions, time blocks/closures, conflict prevention and reservation history.

PostgreSQL may persist only the operational records required for that Portal-native domain plus minimal technical audit data. It must not become a shadow CRM or store duplicate community, resident, unit, document, membership, case, announcement, proposal or voting business records.

## Explicitly out of scope in this phase

- Dataverse Web API, metadata discovery and a Dynamics adapter.
- Direct SharePoint API access or file handling.
- Portal-native document management.
- Reimplementation of CRM-managed resident, community or administrative processes.
- Local copies of CRM membership, role or resident master data.

No Dynamics or SharePoint configuration changes are authorized by this scope decision.

## Authentication and authorization caution

Cognito may authenticate a Portal user, but a Cognito token or browser-supplied community ID does not prove community membership or business permissions. The current prototype's PostgreSQL membership table is not an authoritative source and must not be used for production authorization.

Before production, the Portal needs an explicitly agreed authorization hand-off that respects CRM-managed community scope and permissions. This requirement does not authorize implementation of a Dataverse API in this phase. Until that boundary is available, reservation endpoints remain non-production.

## Current prototype correction

The current MVP contains local prototype routes/tables for memberships, cases, announcements, proposals and votes. These are not the target architecture. Keep them out of production use and retire them only through a reviewed code/data migration. Do not blindly drop tables or data.

Booking and facility-block persistence, overlap locking and reservation history are in scope. Their current local-membership authorization dependency is not production-ready and must be addressed before deployment.

## Release gate

- Portal business functionality is limited to common-area management and reservations.
- Resident files remain managed inside Dynamics CRM.
- No Dataverse API, direct SharePoint integration or separate document workflow is introduced.
- PostgreSQL contains no duplicate CRM business master data or workflows.
- Production authorization for reservations is explicitly resolved before deployment.
- No AWS provisioning, production routing change or deployment occurs without separate approval.
