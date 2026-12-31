# Portal integration audit — 2026-12-31

## Scope and safety

This audit describes the current code on `work/portal-premium-blue-shell`. It is not a production-readiness approval. No production AWS resources, DNS, CloudFront, S3, Amplify, CRM data, Stripe configuration, mobile apps, or mobile WebService are changed by this document.

The deployed frontend entry point remains `src/Portal.Web/src/main.tsx` → `LegacyPortalShell`. The Cognito experience in `PortalGate` is not mounted by the current entry point.

## What the current API actually exposes

The route inventory below is taken from `src/Portal.Api/Program.cs`:

| Area | Implemented routes |
|---|---|
| Health | `GET /health/live`, `GET /health/ready` |
| Identity | `GET /api/v1/memberships` |
| Tenant settings | `GET /api/v1/tenant-settings`, `PUT /api/v1/tenant-settings/time-zone` |
| Cases | `GET/POST /api/v1/cases`, `POST /api/v1/cases/{caseId}/status` |
| Announcements | `GET/POST /api/v1/announcements` |
| Proposals | `GET/POST /api/v1/proposals` |
| Common areas | `GET/POST/PUT/DELETE /api/v1/common-areas` (DELETE deactivates) |
| Bookings | `GET/POST /api/v1/bookings`, `POST /api/v1/bookings/{bookingId}/status`, `GET /api/v1/bookings/{bookingId}/history` |
| Votes | `GET /api/v1/votes`, `POST /api/v1/votes`, `POST /api/v1/votes/{voteId}/ballots` |
| Facility blocks | `GET/POST /api/v1/facility-blocks`, `DELETE /api/v1/facility-blocks/{blockId}` |

All tenant-scoped API routes are currently under `/api/v1` and resolve the tenant from `X-Tenant-Id`. The server validates the Cognito subject against the local `portal_user_tenant_memberships` table and applies PostgreSQL tenant context/RLS. This is not the required operator-verified Cognito-subject → CRM Contact mapping plus live Dynamics CRM membership validation.

## Confirmed frontend/API contract gap

`src/Portal.Web/src/auth/ReservationModulesPanel.tsx` uses `ReservationApiClient`, whose URL builder targets:

`/api/v1/tenants/{tenantId}/...`

It calls `/context`, `/reservation-modules`, `/reservation-modules/{moduleKey}/resources`, module settings, module availability, and `/reservations`.

Those route patterns are **not present** in the current `Program.cs` route inventory. The API currently exposes the older common-area contract (`/common-areas`, `/bookings`, `/facility-blocks`) instead. Consequently, the reservation panel cannot be considered integrated with this API; its first tenant-context/module calls will not resolve against the current server routes.

The ten module labels in the panel (Pool, Gym and the eight additional amenities) are frontend definitions only. The current backend does not expose a ten-module catalog, per-module settings/resources, or module-specific availability endpoints. Do not describe those capabilities as operational until matching backend routes, persistence, authorization, migrations and integration tests exist.

## CRM identity and data ownership blockers

1. `GET /api/v1/memberships` queries `portal_user_tenant_memberships.cognito_sub` directly. No operator-verified identity-link table or live Dynamics CRM membership lookup is implemented in this code path.
2. The API README explicitly states Dataverse/CRM integration is deferred. CRM-owned communities, buildings, apartments, contacts, cases, announcements, voting and documents must not be represented as sourced from the Portal PostgreSQL database.
3. The existing `LegacyPortalShell` uses the existing same-origin CRM session/API. It is the active frontend runtime and must not be replaced with `PortalGate` until a trusted, verified authentication bridge and CRM membership authorization are implemented.
4. Resident self-service remains blocked until resident-to-Cognito identity and community membership are verified by an operator-controlled process.

## Release blockers

- Implement and test operator-verified Cognito-to-CRM identity links and live CRM membership checks without email/phone-based account matching.
- Decide and implement one coherent reservation API contract. Either complete the ten-module/resource API used by `ReservationApiClient`, or deliberately adapt the UI to the currently implemented common-area API. Do not mix the two contracts.
- Add server-side role and tenant-isolation tests for every new route; UI-only role checks are insufficient.
- Complete the full CRM module inventory and read/write integration before claiming the legacy Portal feature set has been migrated.
- Implement and test the notification outbox worker before enabling email/SMS delivery.
- Complete end-to-end staging verification before requesting a production release review.

## Current conclusion

The repository contains useful development work, including Cognito UI code, a tenant-scoped PostgreSQL API, and a draft reservation panel. It does **not** yet contain a complete end-to-end Portal release. This audit intentionally records the concrete contract mismatch rather than masking it with a frontend-only workaround.
