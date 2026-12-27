# Portal API (isolated MVP)

This is a new, separate Portal service. It does not reference or modify the ServiceApp mobile WebService.

## Current API surface

- `GET /health/live` — process liveness.
- `GET /health/ready` — database connectivity readiness.
- `GET /api/v1/cases` — list cases for the authenticated tenant.
- `POST /api/v1/cases` — create a case (manager or board role).
- `GET /api/v1/announcements` — list published tenant announcements.

No generic collection/CRUD endpoint is exposed.

## Required runtime configuration

- `COGNITO_AUTHORITY`: exact Cognito User Pool issuer URL.
- `COGNITO_APP_CLIENT_ID`: Portal app client ID; access tokens must contain matching `client_id` and `token_use=access`.
- `PORTAL_DB_CONNECTION`: Secrets Manager-injected PostgreSQL connection string for the least-privilege application role.

The API requires `X-Tenant-Id` on tenant-scoped requests. It does not trust the header as proof of membership: it verifies the Cognito `sub` against active tenant membership inside the same transaction. The database RLS policies are a second enforcement boundary.

## Build and run

```bash
dotnet restore src/Portal.Api/Portal.Api.csproj
dotnet publish src/Portal.Api/Portal.Api.csproj -c Release -o src/Portal.Api/publish
docker build -t portal-api:local src/Portal.Api
```

The Dockerfile expects the publish output in `src/Portal.Api/publish`.

## Important deployment gates

- Do not deploy until the Cognito pool/client and app DB role are created and verified.
- Apply the SQL migration using a migration/owner identity, never the runtime application identity.
- Runtime DB role must not own tables and must not have `BYPASSRLS`.
- Never inject the PostgreSQL master credential into this service.
- Configure the ALB health check to `/health/ready` after confirming the container port (8080).
- The current frontend is still a prototype; these endpoints are only the first typed API slice, not a complete replacement for its action surface.
