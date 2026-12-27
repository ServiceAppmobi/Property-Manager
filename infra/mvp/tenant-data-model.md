# Portal MVP — CRM-authoritative identity and data boundaries

## Status

This document defines the target model, not a deployed schema. The current branch's `portal_tenants`, `portal_user_tenant_memberships` and local case tables are a prototype implementation. They must not be treated as authoritative business records or used for production onboarding.

## Identity and access authority

- Cognito authenticates the person and supplies an immutable subject (`sub`).
- The backend maps that subject to an existing Dynamics 365 / Dataverse identity/contact using a verified, explicit mapping.
- Email address is not a unique identity key and must never be the sole mapping criterion.
- Dynamics relationships and configured security rules determine the user's communities, properties, units, business role and permissions.
- The Portal must not create an independent business membership/role model that competes with CRM.
- If the subject cannot be mapped, the CRM is unavailable, or access cannot be resolved, deny access. Do not fall back to browser state or local role values.

## Request authorization flow

1. Validate the Cognito token cryptographically (signature/JWKS, issuer, token type/use, client ID or audience as appropriate, and expiry).
2. Read the immutable subject from the validated token.
3. Resolve the subject's CRM identity through the verified mapping.
4. Query CRM-authoritative relationships/security to obtain the permitted communities, properties, units and actions.
5. Treat any community/property ID from the browser as a requested context only; verify it against the resolved allowed set on every request.
6. Authorize the requested record and operation against CRM scope and the mapped business permission.
7. For CRM-owned operations, call the verified existing Dataverse operation and preserve its validation, automation, assignment and audit behavior.
8. For an approved Portal-native transaction, establish a trusted transaction-scoped operational context only after CRM authorization.
9. Fail closed on missing mapping, ambiguous identity, stale/unavailable authorization or unsupported operation.

## Data ownership rules

| Data | Authoritative owner | PostgreSQL policy |
|---|---|---|
| CRM contacts / residents / owners / managers | Dynamics | Do not duplicate |
| Communities / management organizations | Dynamics | Do not duplicate |
| Buildings / properties / units / addresses | Dynamics | Do not duplicate |
| Business memberships / roles / access | Dynamics | Do not duplicate as authority |
| Cases / status / priority / assignment / history | Dynamics | Do not duplicate |
| CRM workflows / SLAs / approvals / queues | Dynamics | Do not reproduce |
| Resident document records, relationships and processes | Dynamics 365; physical files in existing SharePoint | Do not duplicate CRM records or files; access through CRM links |
| Common-area management and reservations | Outside existing CRM scope | Store calendars, availability, booking rules, closures, conflicts and reservation history |
| Facility reservations / closures | Portal-native common-area domain | Store operational calendars, availability, closures, conflicts and reservation history |
| Integration checkpoints / minimal technical audit | Portal | Allowed, minimize and define retention |

A cache or read projection of CRM data is permitted only when necessary, rebuildable from CRM, source-stamped, non-authoritative, and governed by a documented refresh and invalidation policy. It must not become an alternative permission source.

## Portal-native PostgreSQL safeguards

Only after a data item is confirmed Portal-native:

- Use a separate Portal database and restricted runtime role.
- Use tenant/community scope derived by the backend from CRM authorization, not trusted from a client header.
- Enable and force Row-Level Security on scoped operational tables.
- Set transaction-local context only after authorization; pooled connections must not retain context.
- Missing context denies reads and writes.
- Use composite foreign keys or equivalent constraints to prevent cross-community references.
- Keep migrations/admin roles separate from the runtime role.
- Do not store CRM-owned status machines, contact directories or membership records as writable duplicates.

## API contract rules

- Use typed routes and operations mapped to verified CRM or Portal-native workflows.
- Do not expose generic `records.list/create/replace/delete` interfaces.
- Do not accept arbitrary table or collection names.
- Do not add local CRUD endpoints for CRM-owned cases, contacts, communities, properties, units or memberships.
- For CRM writes, expose only explicitly mapped commands and let Dataverse enforce its business rules and audit.
- For Portal-native transactions, enforce server-side authorization, idempotency where appropriate and auditable actor/context metadata.
- Never log tokens, secrets or unnecessary personal data.

## Required acceptance tests

- Unmapped Cognito subject is denied.
- Email collision or email change cannot silently remap identity.
- A user cannot access a community/property/unit outside CRM-authorized scope.
- Editing a browser community ID, URL, header or body cannot grant access.
- CRM role/access revocation takes effect within the documented cache window.
- CRM-owned case status and history are changed only through the existing CRM process.
- A Portal integration identity cannot perform unapproved Dataverse writes.
- Portal-native operational rows cannot be read or written across community boundaries.
- Missing operational context denies access.
- A pooled database connection cannot retain prior request context.
- No PostgreSQL table duplicates CRM master data or CRM-owned workflow state.
