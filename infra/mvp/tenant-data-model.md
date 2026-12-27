# Portal MVP — split ownership data model

## Status

This document defines the target data boundary, not a deployed schema. The current branch's local tenant, membership, case and operational tables are prototype implementation only. Portal-owned operational data may be retained/refined; CRM-like prototype records are not authoritative and must not be used for production onboarding.

## Identity and access

- CRM remains the authority for CRM-owned user-to-community relationships, roles and record access.
- Cognito, if used, provides authentication only; it does not establish business permissions by itself.
- Portal-owned common-area and reservation operations require server-side tenant/community authorization and role checks.
- Never trust browser role selectors or caller-supplied tenant/community IDs as proof of access.
- Dataverse integration is deferred in this phase. Do not invent a local identity or permission database as a substitute for CRM-owned access decisions.
- Until an approved read-only CRM presentation path is available, CRM-owned sample data must be clearly labelled as demo data.

## Data ownership

| Data / process | Authoritative owner | Portal behavior |
|---|---|---|
| CRM contacts / residents / owners / managers | Dynamics CRM | Read-only display |
| Communities / management organizations | Dynamics CRM | Display authorized context |
| Buildings / properties / units / addresses | Dynamics CRM | Read-only display |
| CRM business memberships / roles / access | Dynamics CRM | No local authority |
| Cases / status / priority / assignment / history | Dynamics CRM | Display only; no Portal writes |
| Announcements / proposals / voting / approvals | Dynamics CRM | Display only; no Portal writes |
| Resident document records, relationships and files | Dynamics CRM and existing CRM document handling | No separate Portal document management |
| Common-area inventory, facilities and configuration | Portal | Full management |
| Facility availability, schedules and time blocks | Portal | Full management |
| Reservations / bookings and lifecycle | Portal | Full management |
| Reservation calendars and availability views | Portal | Full management |
| Reservation approval, cancellation and audit history | Portal | Full management |
| Portal operational audit records | Portal | Record actor, tenant/community, action, target, timestamp and outcome |

## Portal restrictions and responsibilities

- Portal create/update/delete operations are allowed only for Portal-owned common-area, facility, availability, calendar and reservation domains.
- Portal must not write to CRM-owned cases, announcements, proposals, votes, residents, units or documents.
- PostgreSQL may store Portal-owned operational data and its audit history; it must not become a shadow CRM.
- No separate Portal document/file store or direct SharePoint integration.
- Do not use prototype local tables to drive CRM-owned production business behavior.
- Do not drop existing prototype tables/data without a reviewed migration and retention decision.

## API contract rules

- Use typed, domain-specific endpoints for Portal-owned common-area and reservation operations.
- Enforce authorization and tenant/community isolation on the server for every read and write.
- Implement reservation lifecycle validation, overlap/concurrency protection and auditable approval/cancellation.
- Do not expose generic `records.list/create/replace/delete` interfaces.
- Do not add local CRUD endpoints for CRM-owned records.
- Any future CRM reads must preserve CRM authorization and record-level visibility.
- Do not implement Dataverse API integration in this phase.

## Required acceptance tests

- Portal UI supports full common-area and reservation/calendar management.
- Portal API allows only authorized operations on Portal-owned domains.
- Portal API does not expose business write operations for CRM-owned domains.
- A user cannot view or mutate Portal-owned records outside their authorized tenant/community.
- Reservation overlap and concurrent approval/cancellation cases are handled safely.
- Audit history records reservation and common-area management actions.
- CRM-owned data is not represented as live until a supported CRM read path is approved.
