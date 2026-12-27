# Portal MVP — read-only presentation data boundary

## Status

This document defines the target read-only model, not a deployed schema. The current branch's local tenant, membership, case and operational tables are prototype implementation only. They are not authoritative business records and must not be used for production onboarding.

## Identity and access

- Dynamics CRM remains the authority for user-to-community relationships, roles and record access.
- Cognito, if used, provides authentication only; it does not establish business permissions.
- The Portal must display only records the user is authorized to see under the existing CRM security model.
- Browser-supplied tenant/community IDs, locally stored roles and prototype membership records are never proof of access.
- Dataverse integration is deferred in this phase. Do not invent a local identity or permission database as a substitute.
- Until an approved read-only CRM presentation path is available, use clearly labelled demo data only.

## Data ownership

| Data / process | Authoritative owner | Portal behavior |
|---|---|---|
| CRM contacts / residents / owners / managers | Dynamics CRM | Read-only display |
| Communities / management organizations | Dynamics CRM | Read-only display |
| Buildings / properties / units / addresses | Dynamics CRM | Read-only display |
| Business memberships / roles / access | Dynamics CRM | No local authority; display only if authorized |
| Cases / status / priority / assignment / history | Dynamics CRM | Read-only display |
| Announcements / proposals / voting / approvals | Dynamics CRM | Read-only display |
| Resident document records, relationships and files | Dynamics CRM and existing CRM document handling | No separate Portal document management |
| Common areas / facilities / reservations | Dynamics CRM | Read-only display |
| Availability / closures / reservation decisions / history | Dynamics CRM | Read-only display |
| Business write operations | Dynamics CRM only | Portal must not issue writes |
| Minimal presentation cache, if later approved | Derived from CRM | Read-only, non-authoritative, rebuildable, source-stamped and governed by expiry/invalidation |

## Portal restrictions

- No Portal create/update/delete endpoints for business records.
- No Portal approval, rejection, cancellation, publishing, voting or booking-management commands.
- No local PostgreSQL business database as a shadow CRM.
- No separate Portal document/file store or direct SharePoint integration.
- Do not use prototype local tables to drive production business behavior.
- Do not drop existing prototype tables/data without a reviewed migration and retention decision.

## API contract rules

- The target API is read-only and typed.
- Do not expose generic `records.list/create/replace/delete` interfaces.
- Do not accept arbitrary table or collection names.
- Do not add local CRUD endpoints for CRM-owned records.
- Any future CRM reads must preserve CRM authorization and record-level visibility.
- Do not implement Dataverse API integration in this phase.

## Required acceptance tests

- Portal UI exposes no business write controls or commands.
- Portal API rejects or does not expose business write operations.
- A user cannot view records outside their CRM-authorized scope.
- Browser changes to community IDs, URLs, headers or query parameters cannot expand access.
- No PostgreSQL table is treated as authoritative for CRM business data or workflow state.
- Demo data is visibly distinguished from live CRM information.
- Resident documents remain managed within Dynamics CRM.
