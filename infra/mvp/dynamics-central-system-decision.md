# Dynamics 365 as the Portal central information system

## Decision

Dynamics 365 / Dataverse is the authoritative system for **all processes concerning communities, buildings, apartments/units, owners, residents and resident documents**. The Portal uses existing CRM records, relationships, permissions and workflows; it must not become a parallel CRM. The only business area outside the existing CRM scope is **management of common areas and reservations**: calendars, availability, booking rules, closures/blocks, conflict prevention and reservation history. Dynamics manages document records, links and processes; physical document files remain in the existing SharePoint repository integrated with CRM.

No CRM credentials were read or changed. No Dataverse metadata was available through an active Dynamics connector during this audit. Therefore, the actual table names, columns, relationships, choices, workflows and security roles remain unverified. Implementation must not guess them.

## System ownership

| Data / process | Authoritative system |
|---|---|
| Communities / management organizations | Dynamics 365 |
| Buildings, properties, units and addresses | Dynamics 365 |
| Owners, residents, tenants, managers and contacts | Dynamics 365 |
| Contact details and communication history | Dynamics 365 |
| Resident cases and their statuses, categories, priorities, assignments and history, where configured | Dynamics 365 |
| Existing business rules, queues, SLAs and approval processes | Dynamics 365 |
| Resident document records, metadata, relationships and document processes | Dynamics 365; physical files in existing integrated SharePoint |
| Common-area management and reservations (calendars, availability, closures, booking conflicts, reservation lifecycle) | Portal operational store (PostgreSQL) |
| Technical integration checkpoints and minimal operational audit | Portal operational store |

PostgreSQL must not become a second source of truth for communities, buildings, apartments/units, owners, residents, resident documents, CRM memberships/permissions, cases or any other community/property-management process. Its business scope is limited to common-area management and reservations: calendars, availability, booking rules, closures, conflict prevention and reservation history. Physical documents remain in the existing SharePoint repository; CRM owns document records, links and workflows. Any cache must be a rebuildable, source-stamped projection with a defined refresh and invalidation policy.

## Identity and authorization

Cognito may authenticate Portal users, but Cognito groups or a Portal-local membership table must not independently define business roles or community access.

The backend must map the immutable authenticated subject to an existing CRM identity/contact through a verified mapping, then resolve community/property/unit access and permissions from CRM-authoritative relationships and security rules. A browser-supplied community ID is only a selector and never proof of access. If the mapping or CRM authorization cannot be verified, deny access.

Revoked CRM access must take effect within a defined and tested cache window. Email address alone must not be used as the unique identity key.

## Dynamics integration

1. Discover the existing environment and its metadata before implementing CRM-backed screens.
2. Inventory table logical names, columns, data types, lookup relationships, choice values, status transitions, ownership and security scope.
3. Inventory business rules, plugins, Power Automate flows, queues, SLAs, assignments and audit history.
4. Map each Portal screen/action to the verified existing CRM table, columns, relationships and supported operation.
5. Reuse existing CRM workflows and server-side validation. Do not invent a separate Portal status machine for a CRM-owned process.
6. Start with read-only integration. Add only narrowly scoped write permissions needed by an explicitly mapped Portal action.
7. Test record-level permissions and ensure CRM audit/history and existing automations still run for Portal-originated commands.

## SharePoint integration

Reuse the existing sites, libraries, folders, content types and CRM document links. Discover the current structure before designing any new taxonomy. Prefer Microsoft Graph Sites.Selected and grant access only to approved sites. Resolve document access through an authorized CRM record; never trust a browser-supplied drive or item ID by itself.

## Current branch impact

The current branch contains an initial standalone Cognito/PostgreSQL tenant and case model. That implementation is not yet aligned with this decision and is not production-ready. In particular, the local tenant, membership and case tables currently act as business records.

Do not deploy or onboard customers using that standalone business-data model. Do not add more CRM-owned business features to it. The next implementation phase is metadata discovery and a verified mapping, followed by refactoring CRM-owned routes to Dataverse. Keep PostgreSQL only for common-area management/reservation operations and minimal integration state.

This decision does not authorize changes to the existing Dynamics CRM, SharePoint, mobile ServiceApp backend, mobile databases, iOS, Android, Stripe or AWS infrastructure.

## Required mapping artifact

Map CRM-backed community, building, apartment, resident and resident-document screens to the existing Dynamics records, relationships, permissions and processes. Map common-area management and reservation functions to the Portal operational store. For every Portal module, document:
- Portal screen and user action
- Existing Dynamics table and column logical names
- Relationships and lookup targets
- Status/choice values and permitted transitions
- Existing workflows, business rules, queues, SLAs and plugins
- Required Dataverse privileges and record scope
- Related SharePoint site/library/folder
- Whether the operation is a CRM read, CRM command or Portal-native transaction

## Release gates

- Authorized Dataverse metadata discovery completed.
- Existing SharePoint structure and CRM document relationships inventoried.
- Identity mapping and CRM-derived authorization verified.
- No duplicate CRM master data or cases are created by Portal.
- CRM workflow, audit and permission tests pass.
- Portal-native PostgreSQL tables are limited to approved transactional use cases.
- Security review and explicit deployment approval completed.
