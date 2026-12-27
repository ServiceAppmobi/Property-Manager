# Dynamics 365 integration contract (implementation gate)

Status: design contract; no Dynamics environment metadata or credentials have been inspected.

## System ownership

Dynamics 365 is the authoritative system for every business process concerning communities, buildings, properties, units, residents/owners, their relationships and permissions, resident documents, cases, notices, proposals, approvals, voting, communications and business history.

Resident files and documents are managed from within Dynamics 365 CRM. The Portal must treat CRM as the sole management entry point and must not implement separate file/document management, direct SharePoint access, or a parallel document repository. Any underlying storage mechanism remains an internal CRM concern and is outside the Portal's scope.

The only Portal-owned business domain is common-area operations and reservations: facility catalogue/references, availability, reservation requests and decisions, time blocks/closures, conflict prevention and reservation history. PostgreSQL may persist only the minimum data required for that domain plus technical audit/outbox/integration state. It must not become a shadow CRM.

## Authentication and authorization

1. Cognito authenticates the Portal user and issues an access token.
2. The API validates the Cognito access token.
3. The API resolves the Cognito subject to the corresponding Dynamics identity using an explicitly configured, verified mapping. Never assume that Cognito `sub`, email, username or a tenant header is a Dataverse record ID.
4. The API obtains the caller's authorized community/property scope and effective role from Dynamics for each request (or from a short-lived cache with a documented invalidation strategy).
5. A client-supplied tenant/community identifier is only a requested scope. The API must verify that the CRM identity is currently authorized for it before any data access.
6. PostgreSQL row-level security is an additional isolation boundary for Portal-owned reservations; it is not the authority for CRM membership.

No request may trust a role supplied by the browser or a client-side community selector.

## Dataverse integration boundary

Implement a server-side adapter behind interfaces for:
- identity resolution;
- authorized community scope and role resolution;
- read access to CRM-owned business records needed for Portal presentation;
- command submission for CRM-owned workflows, where the corresponding CRM operation is explicitly approved;
- document/file information only through existing CRM-managed functionality, if the Portal later needs to display it; no direct SharePoint integration.

Use the supported Dataverse Web API and an application identity with least-privilege security roles. Keep credentials in the approved secret store; never commit secrets, tokens, environment dumps or customer data. Use the environment's discovered organization URL and API version. Handle paging, throttling (429/Retry-After), transient failures, cancellation, correlation IDs and bounded timeouts. Do not silently fall back to local PostgreSQL copies.

## Metadata discovery required before implementing entity mappings

Read-only discovery must establish:
- Dataverse organization URL and environment identity;
- table logical names and primary ID/name columns for communities, properties/buildings, units, contacts/residents and document records;
- relationship schema names and cardinalities;
- ownership/access model, teams/business units and security-role behavior;
- choice/option-set values and state/status semantics;
- how CRM itself manages resident files/documents (discovery only if required later);
- existing flows, plugins, custom APIs and business rules governing cases, announcements, proposals, approvals and voting;
- the canonical Cognito-to-CRM identity mapping.

Do not infer logical names from display labels or create new CRM tables/columns as a workaround. Record discovered metadata and sample sanitized responses in a separate mapping document; never include personal data.

## API ownership correction

The current MVP API contains local PostgreSQL endpoints/tables for cases, announcements, proposals, votes/ballots and local Cognito-to-tenant memberships. These conflict with the ownership contract above and are prototype scaffolding only. They must not be enabled in a production deployment.

The current booking and facility-block endpoints also rely on the local membership table for authorization. They are not production-ready until membership/role/scope resolution is delegated to the Dynamics adapter. Keep their PostgreSQL reservation persistence, overlap locking and RLS only after replacing that authorization dependency.

Before production:
- remove or retire local CRM-owned tables and their grants through a reviewed migration plan (do not blindly drop data);
- replace local membership lookup with the CRM-backed authorization service;
- remove CRM-owned CRUD routes from the Portal API and route supported operations through Dynamics;
- make the UI consume CRM-backed data for CRM-owned modules;
- add contract/integration tests against a non-production Dataverse environment;
- prove cross-community isolation and revoked-membership behavior;
- validate CRM-managed resident file/document access without creating a separate Portal file workflow.

## Safe implementation sequence

1. Read-only Dataverse metadata and identity-mapping discovery.
2. Document exact logical names, relationships, roles, choices and existing workflows.
3. Implement and test the Dataverse adapter with no production writes.
4. Switch Portal membership/scope authorization to CRM and test denial paths.
5. Keep only common-area/reservation business persistence in PostgreSQL.
6. Replace UI data sources and run end-to-end tests.
7. Deploy only after explicit deployment approval.

## Current release gate

The repository's PostgreSQL/API CI proves only the isolated MVP database schema and code compile. It does not prove Dataverse integration, CRM authorization, CRM-managed document workflows, Cognito-to-CRM identity mapping or production readiness. No Portal AWS resources or CRM configuration are changed by this contract.
