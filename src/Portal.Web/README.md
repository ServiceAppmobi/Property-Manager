# Portal Zarządcy — web UI

This folder contains the isolated Portal web application (React, TypeScript, Vite and Tailwind).

## Build

```bash
npm ci
npm run build
```

The build produces `dist/`. A committed lockfile is required for `npm ci`; if the repository does not yet contain one, generate and commit it with the package manager before using this command.

## Authentication and tenant selection — current runtime

The current `src/main.tsx` entry point renders `src/legacy/LegacyPortalShell.tsx`. It preserves the existing ServiceApp CRM-cookie session and same-origin CRM API calls. The user selects only from accounts returned by the authenticated CRM endpoint; the server remains responsible for authorization.

`src/auth/PortalGate.tsx` and the Cognito clients are a separate integration workstream and are **not mounted by the current entry point**. Do not switch the entry point to Cognito or mount reservation screens in the deployed CRM session until an operator-verified bridge exists between Cognito `sub`, CRM Contact GUID and the user's active CRM community membership. Do not link identities by email/phone, introduce self-service linking, or weaken API authorization to make the two sessions appear connected.

The Cognito configuration variables in `.env.example` are for that future, separately verified integration:

- `VITE_AWS_REGION`
- `VITE_COGNITO_USER_POOL_ID`
- `VITE_COGNITO_APP_CLIENT_ID`
- `VITE_PORTAL_API_BASE_URL`

These Vite variables are public client configuration, not secrets. Never put passwords, client secrets, database credentials, or access tokens in build-time environment files or source control. The API URL must be HTTPS in deployed environments.

The Cognito sign-in implementation is not production-ready: MFA selection/setup, password recovery, a verified CRM identity bridge, and end-to-end authorization tests remain outstanding.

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
