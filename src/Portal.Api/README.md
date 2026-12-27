# Portal API (isolated MVP)

This is a new, separate Portal service. It does not reference or modify the ServiceApp mobile WebService.

## Current API surface

- `GET /api/v1/memberships` — list only the authenticated user's active tenant memberships and server-assigned roles; no tenant header is accepted on this discovery route.
- `GET /health/live` — process liveness.
- `GET /health/ready` — database connectivity readiness.
- `GET /api/v1/cases` — list the caller's own cases; manager and board roles can view all cases in the active tenant. Security and accountant roles do not receive other residents' case details.
- `POST /api/v1/cases` — create a case (manager, board, or resident role).
- `POST /api/v1/cases/{caseId}/status` — manager/board-only case status workflow (`open`, `in_progress`, `resolved`, `closed`) with a tenant-scoped audit record; closed cases are terminal.
- `GET /api/v1/announcements` — list published tenant announcements.
- `POST /api/v1/announcements` — create a tenant announcement (manager or board; optional immediate publication).
- `GET /api/v1/proposals` — list tenant proposals.
- `POST /api/v1/proposals` — submit a tenant proposal (manager, board, or resident).
- `GET /api/v1/bookings` — list the caller's bookings; manager, board, and security roles can view tenant bookings.
- `POST /api/v1/bookings` — request a facility booking, with overlap checks against bookings and facility blocks.
- `POST /api/v1/bookings/{bookingId}/status` — approve/reject pending requests (manager, board, security) or cancel an eligible request (resident for own booking; manager/board for tenant bookings).
- `GET /api/v1/facility-blocks` — list future facility closures.
- `POST /api/v1/facility-blocks` — create a closure (manager or security role).
- `GET /api/v1/votes` — list tenant polls, anonymous per-option totals, and the caller's own ballot state; expired open polls are returned as closed.
- `POST /api/v1/votes` — create and immediately open a poll with 2–8 unique options (manager or board only).
- `POST /api/v1/votes/{voteId}/ballots` — cast one ballot per user for an open poll; duplicate and expired submissions are rejected.

No generic collection/CRUD endpoint is exposed.

## Required runtime configuration

- `COGNITO_AUTHORITY`: exact Cognito User Pool issuer URL.
- `COGNITO_APP_CLIENT_ID`: Portal app client ID; access tokens must contain matching `client_id` and `token_use=access`.
- `PORTAL_DB_CONNECTION`: Secrets Manager-injected PostgreSQL connection string for the least-privilege application role.
- `PORTAL_WEB_ORIGIN`: exact HTTPS origin of the deployed Portal UI (scheme + host, no path); CORS allows only this origin and the required API headers/methods.

The API requires a configured exact `PORTAL_WEB_ORIGIN`; it does not use wildcard CORS. The API requires `X-Tenant-Id` on tenant-scoped requests. The header is only a tenant selector, never proof of membership. `GET /api/v1/memberships` returns active memberships for the validated Cognito `sub`; every tenant-scoped request then rechecks that subject against the selected tenant inside the request transaction. Membership suspension takes effect on the next request. The database RLS policies are a second enforcement boundary. Cognito access tokens are validated against the configured issuer/JWKS, expiry, `token_use=access`, and exact app `client_id`; ID tokens are rejected.

## Automated security tests

The API CI pipeline starts a disposable PostgreSQL 16 service and runs two
database suites:

- `tests/postgres-rls.sql` checks isolated RLS behavior, including missing
  tenant context, cross-tenant reads/inserts, self-scoped membership reads,
  and transaction-local context cleanup.
- `tests/postgres-schema-integration.sql` applies migrations 001–009 in order,
  checks runtime-role grants, validates announcement publication constraints,
  and exercises the actual migration-created RLS policies against synthetic
  tenants A and B.

These database tests do not replace end-to-end Cognito/API tests or the full
release security matrix.

Run locally against a disposable PostgreSQL database:

```bash
PGPASSWORD=postgres psql -h localhost -U postgres -d portal_rls_test -v ON_ERROR_STOP=1 -f src/Portal.Api/tests/postgres-rls.sql
PGPASSWORD=postgres psql -h localhost -U postgres -d portal_rls_test -v ON_ERROR_STOP=1 -f src/Portal.Api/tests/postgres-schema-integration.sql
```

## Build and run

```bash
dotnet restore src/Portal.Api/Portal.Api.csproj
dotnet publish src/Portal.Api/Portal.Api.csproj -c Release -o src/Portal.Api/publish
docker build -t portal-api:local src/Portal.Api
```

The Dockerfile expects the publish output in `src/Portal.Api/publish`.

## Important deployment gates

- Do not deploy until the Cognito pool/client and app DB role are created and verified.
- Apply SQL migrations in order using a dedicated migration/owner identity, never the runtime application identity:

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

Migration 006 normalizes legacy draft timestamps and adds a database constraint so a published announcement always has a publication timestamp and a draft never does. Migration 007 adds partial/composite indexes for the tenant/facility/time overlap checks used by booking and closure creation. Migration 008 grants the runtime role insert-only access to polls and options; the API limits poll creation to manager and board roles. Migration 009 adds tenant-isolated case status history and the narrowly scoped database grants required by the API; only manager/board requests can invoke the status transition endpoint. The API's announcement read query also excludes any invalid/null publication timestamp defensively.

The grants file intentionally enables only the endpoints currently implemented; remaining domain tables have no runtime grants.
- Runtime DB role must not own tables and must not have `BYPASSRLS`.
- Never inject the PostgreSQL master credential into this service.
- Configure the ALB health check to `/health/ready` after confirming the container port (8080).
- The current frontend is still a prototype; these endpoints are only the first typed API slice, not a complete replacement for its action surface.
