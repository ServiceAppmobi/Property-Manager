# Premium Blue Portal refresh — implementation notes

## Scope

This branch applies a visual refresh to the isolated Portal Web application only. It does not change the public ServiceApp website, mobile applications, mobile API, Stripe flows, Portal API routes, PostgreSQL schema, Cognito configuration, or AWS infrastructure.

## UI changes

- Introduces a responsive Premium Blue shell with a compact ServiceApp brand bar, security indicator, clear page hierarchy, and a wider workspace when a tenant is selected.
- Restyles membership selection, operational panels, forms, calendar cards, status messaging, and focus/hover states.
- Keeps the blue/navy palette; no green/orange brand accents are introduced.
- Adds responsive spacing and card behavior for smaller screens.

## Preserved behavior

- PortalGate remains the active entry component.
- Cognito sign-in, confirmation-code and forced-new-password flows remain unchanged.
- Memberships and roles continue to come from the authenticated Portal API; there is no client-side role impersonation.
- API requests continue to use the typed PortalApiClient, bearer access token, and selected X-Tenant-Id.
- Facility/common-area, booking, approval, cancellation, availability-block and audit-history operations are unchanged.

## Release boundary

This is a code-only visual change on a feature branch. It is not a production deployment. The existing production /portal/ currently uses a different S3-hosted legacy application shell and a serviceapp_auth session guard. The isolated Portal MVP uses Cognito and a typed /api/v1 API. Before publishing this UI to the existing /portal/ route, the authentication/session handoff and API hosting configuration must be explicitly reconciled and tested. Do not replace the live index.html or upload this build until that gate passes.

No changes are made to CloudFront, S3, Amplify, ECS, databases, DNS, or public-site routing by this branch.
