# Portal Zarządcy — web UI

This folder contains the isolated Portal web application (React, TypeScript, Vite and Tailwind).

## Build

```bash
npm ci
npm run build
```

The build produces `dist/`. A committed lockfile is required for `npm ci`; if the repository does not yet contain one, generate and commit it with the package manager before using this command.

## Authentication and tenant selection

The web entry point renders `src/auth/PortalGate.tsx`. Authentication uses the dedicated Portal Cognito User Pool through AWS Amplify Auth. The UI obtains the Cognito access token from the SDK and calls `GET /api/v1/memberships`. Portal tenant membership and operational role are returned by the authenticated Portal API. The user cannot select or impersonate a role.

Configure the variables documented in `.env.example` in the deployment environment:

- `VITE_AWS_REGION`
- `VITE_COGNITO_USER_POOL_ID`
- `VITE_COGNITO_APP_CLIENT_ID`
- `VITE_PORTAL_API_BASE_URL`

These Vite variables are public client configuration, not secrets. Never put passwords, client secrets, database credentials, or access tokens in build-time environment files or source control. The API URL must be HTTPS in deployed environments.

The current sign-in screen handles standard password sign-in, SMS/email/TOTP confirmation, and the forced new-password challenge. MFA selection/setup and password recovery are not yet implemented and must be completed and tested before production onboarding.

## Functional ownership in the Portal

The Portal owns and manages these operational modules:

- **Common areas and facilities:** list, create, edit, activate/deactivate, archive, description, capacity and reservation-approval policy.
- **Reservations:** create and list reservations, enforce active common area and capacity, prevent overlapping reservations, approve/reject pending requests and cancel eligible bookings.
- **Calendars:** seven-day reservation calendar view.
- **Availability:** create/list/remove facility time blocks and closures.

The API client is in `src/api/portalApi.ts`. It sends the access token and selected tenant ID, does not persist tokens itself, and uses typed, domain-specific endpoints. The API enforces authorization and tenant isolation; hiding a button is never the security boundary.

## Dynamics CRM boundary

Dynamics CRM remains responsible for communities, buildings, apartments, residents, cases, announcements, proposals, voting, resident documents and all other CRM-owned processes. The Portal may display authorized CRM-owned information in a future phase, but it does not manage those records.

Dataverse/API integration is deferred. The current Portal does not yet show live CRM data. Resident files continue to be managed in Dynamics CRM using its existing document handling; there is no separate Portal document manager or direct SharePoint integration.

## Legacy prototype and production gate

The recovered `src/App.tsx` contains a generic `POST actions` CRUD adapter, local role/community selectors, and seeded demonstration data. It is not mounted by the current application entry point and must not be reconnected to production. Keep it as a visual/source reference only.

Before production deployment:

1. Provision and verify the separate Portal Cognito User Pool and app client.
2. Complete password recovery, forced password change, and every supported MFA enrollment/selection path.
3. Add a committed npm lockfile and enforce reproducible CI builds.
4. Complete common-area configuration, calendar/time-zone rules, reservation audit history and any remaining operational workflows.
5. Verify tenant isolation and PostgreSQL RLS using a non-owner runtime role.
6. Implement a separately approved, read-only Dynamics presentation integration that respects CRM authorization.
7. Run end-to-end tests against deployed staging resources before enabling customer access.

This UI is an integration milestone, not a production-ready release.
