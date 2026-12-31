# Portal API — Portal-owned operations

This is a separate Portal service. It does not reference or modify the ServiceApp mobile WebService.

## Ownership boundary

The Portal API exposes operational writes only for Portal-owned domains:
- common areas and facilities;
- facility availability/time blocks;
- reservations, including creation, approval, rejection and cancellation.

Dynamics CRM remains responsible for communities, buildings, apartments, residents, cases, announcements, proposals, voting, resident documents and all other CRM-owned processes. Existing case, announcement, proposal and voting API routes remain in the API for compatibility; their data ownership and any future CRM integration must be handled without removing these contracts.

The API reads the authenticated contact, community relationships and Portal role directly from Dynamics CRM on every membership listing and every tenant-scoped authorization check. Cognito's verified access-token username is matched to a unique active CRM contact by emailaddress1, with the legacy middlename login field as a fallback only when no email match exists. Ambiguous, inactive, missing or unsupported CRM identities fail closed.

The CRM account GUID is the tenant ID. PostgreSQL portal_tenants is maintained only as a minimal operational projection (name, country code and stable CRM GUID) so Portal-owned records can use foreign keys and tenant RLS. PostgreSQL portal_user_tenant_memberships is not read or written by the API and is no longer an authorization source. The legacy table and existing rows are retained; they are not deleted. CRM role values and board-member account lookups are mapped to Portal roles using the retrieved Dataverse schema. Unknown roles do not receive access.

## Current API surface

- `GET /health/live` — process liveness.
- `GET /health/ready` — database connectivity readiness.
- `GET /api/v1/memberships` — list the authenticated user's active Portal tenant memberships and Portal operational role.
- `GET /api/v1/common-areas` — list common areas for the selected tenant.
- `POST /api/v1/common-areas` — create a common area (manager/board), including whether reservations require approval.
- `PUT /api/v1/common-areas/{commonAreaId}` — update name, description, capacity, reservation-approval policy and active state (manager/board).
- `DELETE /api/v1/common-areas/{commonAreaId}` — deactivate a common area without deleting historical reservation references (manager/board).
- `GET /api/v1/bookings` — list the caller's bookings; manager, board and security roles can view tenant bookings.
- `POST /api/v1/bookings` — create a reservation for an active Portal common area; checks capacity, time range and conflicts, and applies that area's approval policy.
- `POST /api/v1/bookings/{bookingId}/status` — approve/reject pending requests (manager, board, security) or cancel an eligible request (resident for own booking; manager/board for tenant bookings); every transition is written to immutable tenant-scoped history in the same transaction.
- `GET /api/v1/bookings/{bookingId}/history` — read a booking's lifecycle history (manager, board, security for tenant bookings; resident for own booking).
- `GET /api/v1/facility-blocks` — list future facility closures/time blocks.
- `POST /api/v1/facility-blocks` — create a closure for an active common area (manager, board or security role).
- `DELETE /api/v1/facility-blocks/{blockId}` — remove a scheduled closure (manager, board or security role).

Existing case, announcement, proposal and voting API routes and client contracts are retained. Do not remove or rename these endpoints without an explicit request. CRM data synchronization remains a separate integration concern; resident documents continue to be handled in CRM.

## Authorization and tenant isolation

- `COGNITO_AUTHORITY`: exact Cognito User Pool issuer URL.
- `COGNITO_APP_CLIENT_ID`: Portal app client ID; access tokens must contain matching `client_id` and `token_use=access`.
- `PORTAL_DB_CONNECTION`: Secrets Manager-injected PostgreSQL connection string for the least-privilege application role.
- `PORTAL_WEB_ORIGIN`: exact HTTPS origin of the deployed Portal UI (scheme + host, no path); CORS permits only this origin and required methods/headers.

The API requires a configured exact `PORTAL_WEB_ORIGIN`. Tenant-scoped requests require `X-Tenant-Id`; this header is a selector, never proof of membership. Every tenant-scoped request validates the Cognito access-token username against the current Dynamics CRM contact, active status, community relationships and CRM role inside the request transaction, then applies transaction-local PostgreSQL RLS context. The Cognito `sub` remains the immutable Portal actor identifier for audit/history fields; it is not used as a CRM login key. Runtime DB role must not own tables and must not have `BYPASSRLS`. Manager/board authorization is enforced server-side for common-area management; resident/security access is constrained by each operation.

Reservation and closure creation use a tenant/facility advisory transaction lock and check overlapping active reservations and blocks. Booking creation also requires an active common-area record and enforces its configured capacity. Common-area deactivation is soft so historical bookings remain meaningful.

## Database migrations

Apply in order with the dedicated migration/owner identity, never the runtime application identity:

1. `db/migrations/001_initial_tenant_schema.sql`
2. `db/migrations/002_portal_domain_schema.sql`
3. Provision the `portal_app` login/credential through the approved AWS credential process.
4. `db/migrations/003_runtime_role_grants.sql`
5. `db/migrations/004_case_visibility_index.sql`
6. `db/migrations/005_nullable_announcement_publication.sql`
7. `db/migrations/006_announcement_publication_consistency.sql`
8. `db/migrations/007_facility_overlap_indexes.sql`
9. `db/migrations/008_vote_creation_grants.sql`
10. `db/migrations/009_case_status_history.sql`
11. `db/migrations/010_common_areas.sql`
12. `db/migrations/011_booking_status_history.sql`
13. `db/migrations/012_crm_tenant_projection.sql`

Migrations 001–009 include legacy prototype tables for CRM-owned concepts. The API retains the existing case/announcement/proposal/voting route contracts. The legacy tables and data must not be dropped or repurposed without a reviewed migration decision. Do not drop legacy tables or data without a reviewed retention/migration decision. Migration 010 creates the Portal-owned common-area inventory with forced tenant RLS and grants only the runtime permissions required by common-area management and booking lifecycle updates. Migration 011 creates append-only reservation lifecycle history with forced tenant RLS and runtime SELECT/INSERT grants.

## Automated security tests

The API CI pipeline starts a disposable PostgreSQL 16 service and runs:
- `tests/postgres-rls.sql` — tenant boundary behavior and transaction-local context cleanup.
- `tests/postgres-schema-integration.sql` — applies migrations 001–009 and checks the migration-created policies against synthetic tenants A and B.

The schema integration test applies migrations 010–011 and verifies common-area and booking-history tenant RLS, common-area create/update/deactivate grants, booking lifecycle and audit-history grants, and facility-block deletion grants. These database tests do not replace end-to-end Cognito/API tests or the full release security matrix.

## Build and run

```bash
dotnet restore src/Portal.Api/Portal.Api.csproj
dotnet publish src/Portal.Api/Portal.Api.csproj -c Release -o src/Portal.Api/publish
docker build -t portal-api:local src/Portal.Api
```

The Dockerfile expects the publish output in `src/Portal.Api/publish`.

## Deployment gates

- Do not deploy until the Cognito pool/client, Portal membership administration and DB runtime role are created and verified.
- Apply migrations only with the dedicated migration identity.
- Runtime DB role must not own tables and must not have `BYPASSRLS`.
- Never inject the PostgreSQL master credential into this service.
- Configure the ALB health check to `/health/ready` after confirming the container port (8080).
- Contact/community/membership/role reads are live Dynamics CRM reads. The remaining legacy case/announcement/proposal/voting routes are still backed by their existing PostgreSQL prototype tables and are not represented as CRM-synchronized.
- No AWS provisioning, production routing change or deployment is authorized by this README.


## Community time-zone settings

Each Portal tenant has an optional IANA `time_zone` setting. It is intentionally
left NULL on migration and must be configured by a tenant manager; the API does
not infer a zone from the country code because Brazil and Mexico span multiple
time zones.

- `GET /api/v1/tenant-settings` returns the selected tenant's settings.
- `PUT /api/v1/tenant-settings/time-zone` accepts `{ "timeZone": "America/Sao_Paulo" }`
  and is restricted to the manager role.
- The API validates the identifier against PostgreSQL's `pg_timezone_names`.
- Runtime database access is limited to updating the `time_zone` column; no
  general tenant update permission is granted.

This establishes configuration storage and authorization. Booking input/display
must still be converted to and rendered in the configured community time zone,
including daylight-saving gaps and overlaps, before this feature is considered
complete.
