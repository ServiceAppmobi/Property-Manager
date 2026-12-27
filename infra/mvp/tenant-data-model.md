# Portal MVP — tenant resolver and PostgreSQL isolation model

This is the initial implementation contract for the Portal API. It is not a deployed database schema.

## Core identity model

- `users`: Portal identity mapped to the Cognito subject (`cognito_sub`); do not use email as the primary identity key.
- `tenants`: one legal/customer account or property-management organization.
- `tenant_memberships`: user-to-tenant membership, status, role and permission set.
- `properties`: property/building records owned by a tenant.
- `units`: apartments/units owned by a property and tenant.
- `external_system_mappings`: tenant-scoped mapping to Dynamics environment/account/contact IDs and SharePoint site/library identifiers.
- Domain tables for cases, announcements, proposals, votes, bookings, facility blocks, messages and video conferences must each include a non-null `tenant_id`.

Use UUID primary keys for internal IDs. External Dynamics and SharePoint IDs are stored as scoped mappings, never as authorization credentials.

## Tenant resolution flow

1. Validate the Cognito JWT cryptographically (JWKS signature, issuer, audience/client ID, token_use and expiry).
2. Read the immutable subject from the validated token.
3. Query active `tenant_memberships` for that subject.
4. If there is exactly one active membership, select it. If there are multiple, require the user to select one from the server-returned membership list.
5. On selection, verify membership again server-side and resolve the tenant's permissions.
6. Establish the tenant context for the request. The client cannot override it with a query parameter, header, form field or local-storage value.
7. For every operation, enforce both tenant membership and the user's role/permission within that tenant.

Membership suspension/removal must take effect on the next request; do not rely solely on long-lived tenant claims embedded in a token.

## PostgreSQL isolation

- Use a separate Portal PostgreSQL database and dedicated runtime role.
- The runtime role is not the database owner, has no superuser privilege and cannot bypass Row-Level Security.
- Enable and force Row-Level Security on tenant-owned tables.
- Policies compare each row's `tenant_id` with a transaction-local tenant context established by trusted backend middleware.
- Set the tenant context with transaction-scoped configuration (e.g. `SET LOCAL` / `set_config(..., true)`) after membership validation; never set a session-wide tenant context on a pooled connection.
- Missing or invalid tenant context must deny access by default.
- All tenant-owned foreign keys should include tenant identity where practical (composite constraints such as `(tenant_id, property_id)`) so cross-tenant references cannot be created accidentally.
- Migration/administrative roles are separate from the runtime role. The API must never connect as the RDS master user.

## API contract rules

- Prefer typed routes such as `GET /api/v1/cases`, `POST /api/v1/bookings`, and `GET /api/v1/documents/{id}`.
- Do not expose `records.list/create/replace/delete` as a generic collection interface.
- Do not accept arbitrary table or collection names from clients.
- For update/delete, load the record within the already-resolved tenant scope; a foreign-tenant ID should return a non-disclosing 404/403 response.
- Use idempotency keys for retryable create operations.
- Audit sensitive actions with actor subject, tenant, action, resource ID, timestamp and correlation ID. Never log access tokens or secrets.

## Tenant roles

Initial roles are tenant-scoped:
- `tenant_owner`
- `property_manager`
- `board_member`
- `accountant`
- `security_staff`
- `resident`
- `auditor_read_only`

The UI role selector in the prototype must be replaced with permissions from this membership model. The same person can have different roles in different tenants.

## Acceptance tests

- A user with no active membership cannot access tenant data.
- A user belonging to tenant A cannot read, create, update or delete tenant B records.
- A user cannot switch tenant by editing a request header, URL, body or browser state.
- A user with two memberships can select only one of those memberships.
- Revoked membership is denied on the next request.
- Missing tenant context returns no rows and rejects writes.
- A connection returned to the pool cannot retain the previous request's tenant context.
- Direct cross-tenant foreign-key references fail.
- Read-only roles cannot execute writes even if the UI attempts them.
