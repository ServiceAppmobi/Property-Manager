# Portal Zarządcy — web UI

This folder contains the isolated Portal web application (React, TypeScript, Vite and Tailwind).

## Build

```bash
npm ci
npm run build
```

The build produces `dist/`. A committed lockfile is required for `npm ci`; if the repository does not yet contain one, generate and commit it with the package manager before using this command.

## Authentication and tenant selection

The web entry point renders `src/auth/PortalGate.tsx`, not the recovered prototype. Authentication uses the dedicated Portal Cognito User Pool through AWS Amplify Auth. The UI obtains the Cognito access token from the SDK and calls `GET /api/v1/memberships`. Tenant names and roles shown in the UI come from that authenticated API response. The user cannot select or impersonate a role.

Configure the variables documented in `.env.example` in the deployment environment:

- `VITE_AWS_REGION`
- `VITE_COGNITO_USER_POOL_ID`
- `VITE_COGNITO_APP_CLIENT_ID`
- `VITE_PORTAL_API_BASE_URL`

These Vite variables are public client configuration, not secrets. Never put passwords, client secrets, database credentials, or access tokens in build-time environment files or source control. The API URL must be HTTPS in deployed environments.

The current sign-in screen handles standard password sign-in, SMS/email/TOTP confirmation, and the forced new-password challenge. MFA selection/setup and password recovery are not yet implemented and must be completed and tested before production onboarding.

## Current UI/API integration

After the user selects an active membership, the gate loads these typed API resources for that tenant:

- cases;
- published announcements;
- proposals;
- bookings;
- votes and options;
- future facility blocks.

It exposes create actions for cases, proposals, announcements, polls, bookings, and facility closures; residents can cast ballots and cancel their own eligible bookings, while management/security roles can process booking decisions according to server-side permissions. Server-side authorization remains authoritative; hiding a button is never the security boundary.

The API client is in `src/api/portalApi.ts`. It sends the access token and selected tenant ID, does not persist tokens itself, and uses no generic CRUD/action endpoint.

## Recovered prototype and production gate

The original recovered `App.tsx` contains a generic `POST actions` CRUD adapter, local role/community selectors, and seeded demonstration data. It is not mounted by the current application entry point and must not be reconnected to production. Keep the prototype as a visual/source reference only until each remaining module is migrated to explicit typed endpoints.

Before production deployment:

1. Provision and verify the separate Portal Cognito User Pool and app client.
2. Complete password recovery, forced password change, and every supported MFA enrollment/selection path.
3. Add a committed npm lockfile and enforce reproducible CI builds.
4. Complete all remaining module write workflows and their server-side authorization tests.
5. Verify tenant isolation and PostgreSQL RLS using a non-owner runtime role.
6. Implement tenant-authorized SharePoint document access and read-only Dynamics integration.
7. Run end-to-end tests against deployed staging resources before enabling customer access.

This UI is an integration milestone, not a production-ready release.
